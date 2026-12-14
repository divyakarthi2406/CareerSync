const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');

const backendDirectory = path.resolve(__dirname, '..');

function delay(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

function getAvailablePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();

    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(port);
      });
    });
  });
}

function request(baseUrl, requestPath, method = 'GET', body) {
  const url = new URL(requestPath, baseUrl);
  const payload = body === undefined ? undefined : JSON.stringify(body);

  return new Promise((resolve, reject) => {
    const req = http.request(
      url,
      {
        method,
        headers: payload
          ? {
              'Content-Type': 'application/json',
              'Content-Length': Buffer.byteLength(payload),
            }
          : {},
      },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('error', reject);
        res.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8');

          try {
            resolve({
              status: res.statusCode,
              body: text ? JSON.parse(text) : null,
            });
          } catch (error) {
            reject(new Error(`Endpoint returned invalid JSON: ${error.message}`));
          }
        });
      }
    );

    req.on('error', reject);

    if (payload) {
      req.write(payload);
    }

    req.end();
  });
}

async function waitForHealth(child, baseUrl) {
  const deadline = Date.now() + 45000;

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error('Backend exited before becoming healthy; check MongoDB connectivity.');
    }

    try {
      const response = await request(baseUrl, '/api/health');

      if (response.status === 200) {
        assert.deepEqual(response.body, {
          status: 'ok',
          database: 'connected',
        });
        return;
      }

      throw new Error(`Health endpoint returned HTTP ${response.status}.`);
    } catch (error) {
      if (!['ECONNREFUSED', 'ECONNRESET'].includes(error.code)) {
        throw error;
      }
    }

    await delay(250);
  }

  throw new Error('Backend did not become healthy within 30 seconds; check MongoDB connectivity.');
}

async function stopBackend(child) {
  if (child.exitCode !== null) {
    return;
  }

  const exited = once(child, 'exit');
  child.kill();

  await Promise.race([
    exited,
    delay(5000).then(() => {
      throw new Error('Backend process did not stop after the smoke test.');
    }),
  ]);
}

async function runSmokeTest() {
  const port = await getAvailablePort();
  const baseUrl = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server.js'], {
    cwd: backendDirectory,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let startupDiagnostics = '';
  child.stdout.on('data', (chunk) => {
    startupDiagnostics += chunk.toString('utf8');
  });
  child.stderr.on('data', (chunk) => {
    startupDiagnostics += chunk.toString('utf8');
  });
  let taskId;
  let categoryId;
  let failure;

  try {
    await waitForHealth(child, baseUrl);
    const initialStatsResponse = await request(baseUrl, '/api/stats');
    assert.equal(initialStatsResponse.status, 200);
    const initialStats = initialStatsResponse.body;
    assert.equal(initialStats.weeklyProductivity.length, 7);

    const categoriesResponse = await request(baseUrl, '/api/categories');
    assert.equal(categoriesResponse.status, 200);
    for (const name of ['DSA', 'SQL', 'LeetCode', 'Aptitude', 'GATE', 'Other']) {
      assert.ok(categoriesResponse.body.categories.some((category) => category.name === name));
    }

    const uniqueMarker = randomUUID();
    const categoryName = `Smoke ${uniqueMarker}`;
    const createdCategory = await request(baseUrl, '/api/categories', 'POST', {
      name: categoryName,
      color: '#7654cc',
    });
    assert.equal(createdCategory.status, 201);
    categoryId = createdCategory.body.category._id;
    assert.ok(categoryId);

    const duplicateCategory = await request(baseUrl, '/api/categories', 'POST', {
      name: categoryName.toUpperCase(),
    });
    assert.equal(duplicateCategory.status, 409);

    const invalidCategoryColor = await request(baseUrl, '/api/categories', 'POST', {
      name: `Invalid color ${uniqueMarker}`,
      color: 'violet',
    });
    assert.equal(invalidCategoryColor.status, 400);

    const missingTitle = await request(baseUrl, '/api/tasks', 'POST', {
      description: 'This request must be rejected.',
    });
    assert.equal(missingTitle.status, 400);

    const invalidCategory = await request(baseUrl, '/api/tasks', 'POST', {
      title: 'Invalid category test',
      category: 'Not a category',
    });
    assert.equal(invalidCategory.status, 400);

    const today = new Date();
    const dueToday = new Date(Date.UTC(
      today.getUTCFullYear(),
      today.getUTCMonth(),
      today.getUTCDate(),
      12
    ));
    const createdResponse = await request(baseUrl, '/api/tasks', 'POST', {
      title: `CareerSync smoke ${uniqueMarker}`,
      description: `Smoke test marker ${uniqueMarker}`,
      category: categoryName,
      priority: 'High',
      status: 'Pending',
      dueDate: dueToday.toISOString(),
    });
    assert.equal(createdResponse.status, 201);
    taskId = createdResponse.body.task._id;
    assert.ok(taskId);

    const listResponse = await request(
      baseUrl,
      `/api/tasks?search=${encodeURIComponent(uniqueMarker)}&category=${encodeURIComponent(categoryName)}&priority=High&status=Pending`
    );
    assert.equal(listResponse.status, 200);
    assert.equal(listResponse.body.tasks.length, 1);
    assert.equal(listResponse.body.tasks[0]._id, taskId);

    const itemResponse = await request(baseUrl, `/api/tasks/${taskId}`);
    assert.equal(itemResponse.status, 200);
    assert.equal(itemResponse.body.task.title, `CareerSync smoke ${uniqueMarker}`);

    const createStats = await request(baseUrl, '/api/stats');
    assert.equal(createStats.status, 200);
    assert.equal(createStats.body.total, initialStats.total + 1);
    assert.equal(createStats.body.pending, initialStats.pending + 1);
    assert.equal(
      createStats.body.categoryStats.find(({ category }) => category === categoryName).count,
      1
    );
    assert.equal(createStats.body.dueToday, initialStats.dueToday + 1);
    assert.ok(createStats.body.upcomingDeadlines.some(({ _id }) => _id === taskId));

    const inUseDelete = await request(baseUrl, `/api/categories/${categoryId}`, 'DELETE');
    assert.equal(inUseDelete.status, 409);

    const invalidUpdate = await request(baseUrl, `/api/tasks/${taskId}`, 'PUT', {
      status: 'Started',
    });
    assert.equal(invalidUpdate.status, 400);

    const updateResponse = await request(baseUrl, `/api/tasks/${taskId}`, 'PUT', {
      status: 'Completed',
      priority: 'Medium',
    });
    assert.equal(updateResponse.status, 200);
    assert.equal(updateResponse.body.task.status, 'Completed');
    const firstCompletedAt = updateResponse.body.task.completedAt;
    assert.ok(firstCompletedAt);

    const completedStats = await request(baseUrl, '/api/stats');
    assert.equal(completedStats.status, 200);
    assert.equal(completedStats.body.completed, initialStats.completed + 1);
    assert.equal(completedStats.body.dueToday, initialStats.dueToday);
    assert.equal(completedStats.body.completionPercentage, Math.round(
      ((initialStats.completed + 1) / (initialStats.total + 1)) * 100
    ));
    assert.equal(
      completedStats.body.weeklyProductivity.at(-1).completed,
      initialStats.weeklyProductivity.at(-1).completed + 1
    );
    assert.equal(completedStats.body.statusDistribution.find(({ status }) => status === 'Completed').count, initialStats.completed + 1);

    const repeatedCompletion = await request(baseUrl, `/api/tasks/${taskId}`, 'PUT', {
      priority: 'Medium',
    });
    assert.equal(repeatedCompletion.status, 200);
    assert.equal(repeatedCompletion.body.task.completedAt, firstCompletedAt);

    const reopenedTask = await request(baseUrl, `/api/tasks/${taskId}`, 'PUT', {
      status: 'Pending',
    });
    assert.equal(reopenedTask.status, 200);
    assert.equal(reopenedTask.body.task.completedAt, null);

    const completedAgain = await request(baseUrl, `/api/tasks/${taskId}`, 'PUT', {
      status: 'Completed',
    });
    assert.equal(completedAgain.status, 200);
    assert.ok(new Date(completedAgain.body.task.completedAt).getTime() >= new Date(firstCompletedAt).getTime());

    const renamedCategory = `${categoryName} renamed`;
    const renameResponse = await request(baseUrl, `/api/categories/${categoryId}`, 'PUT', {
      name: renamedCategory,
      color: '#4488cc',
    });
    assert.equal(renameResponse.status, 200);
    assert.equal(renameResponse.body.category.name, renamedCategory);
    assert.equal(renameResponse.body.category.color, '#4488cc');

    const taskAfterRename = await request(baseUrl, `/api/tasks/${taskId}`);
    assert.equal(taskAfterRename.body.task.category, renamedCategory);

    const dynamicFilter = await request(baseUrl, `/api/tasks?category=${encodeURIComponent(renamedCategory)}`);
    assert.equal(dynamicFilter.status, 200);
    assert.equal(dynamicFilter.body.tasks.length, 1);

    for (const sort of ['createdAt', 'dueDate', 'priority']) {
      const sorted = await request(baseUrl, `/api/tasks?sort=${sort}`);
      assert.equal(sorted.status, 200);
    }

    const invalidSort = await request(baseUrl, '/api/tasks?sort=title');
    assert.equal(invalidSort.status, 400);

    const invalidId = await request(baseUrl, '/api/tasks/not-an-object-id');
    assert.equal(invalidId.status, 400);

    const missingTaskId = randomBytes(12).toString('hex');
    const missingTask = await request(baseUrl, `/api/tasks/${missingTaskId}`);
    assert.equal(missingTask.status, 404);

    const deleteResponse = await request(baseUrl, `/api/tasks/${taskId}`, 'DELETE');
    assert.equal(deleteResponse.status, 200);
    taskId = undefined;

    const deletedTask = await request(baseUrl, `/api/tasks/${createdResponse.body.task._id}`);
    assert.equal(deletedTask.status, 404);

    const finalStats = await request(baseUrl, '/api/stats');
    assert.equal(finalStats.status, 200);
    assert.equal(finalStats.body.total, initialStats.total);
    assert.equal(finalStats.body.dueToday, initialStats.dueToday);

    const deleteCategory = await request(baseUrl, `/api/categories/${categoryId}`, 'DELETE');
    assert.equal(deleteCategory.status, 200);
    categoryId = undefined;

    console.log('Backend smoke test passed: task/category CRUD, validation, safe deletion, rename associations, sorting, completion lifecycle, deadlines, and analytics.');
  } catch (error) {
    failure = error;
  }

  if (taskId) {
    try {
      const cleanup = await request(baseUrl, `/api/tasks/${taskId}`, 'DELETE');
      if (cleanup.status !== 200 && cleanup.status !== 404) {
        throw new Error(`Test task cleanup returned HTTP ${cleanup.status}.`);
      }
    } catch (error) {
      if (failure) {
        failure = new Error(`${failure.message}; test task cleanup failed: ${error.message}`);
      } else {
        failure = error;
      }
    }
  }

  if (categoryId) {
    try {
      const cleanup = await request(baseUrl, `/api/categories/${categoryId}`, 'DELETE');
      if (cleanup.status !== 200 && cleanup.status !== 404) {
        throw new Error(`Test category cleanup returned HTTP ${cleanup.status}.`);
      }
    } catch (error) {
      if (failure) {
        failure = new Error(`${failure.message}; test category cleanup failed: ${error.message}`);
      } else {
        failure = error;
      }
    }
  }

  try {
    await stopBackend(child);
  } catch (error) {
    if (failure) {
      failure = new Error(`${failure.message}; ${error.message}`);
    } else {
      failure = error;
    }
  }

  if (failure) {
    if (child.exitCode !== null) {
      await delay(50);
    }

    const safeDiagnostics = startupDiagnostics
      .split(/\r?\n/)
      .filter((line) => /^(MongoDB (connected|connection (failed|error):)|Server (listening|startup failed:)|Error:)/.test(line))
      .join(' ');
    throw new Error(safeDiagnostics ? `${failure.message}; ${safeDiagnostics}` : failure.message);
  }
}

runSmokeTest().catch((error) => {
  console.error(`Backend smoke test failed: ${error.message}`);
  process.exitCode = 1;
});
