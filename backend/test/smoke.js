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
  const deadline = Date.now() + 30000;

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
    stdio: 'ignore',
  });
  let taskId;
  let failure;

  try {
    await waitForHealth(child, baseUrl);
    const initialStatsResponse = await request(baseUrl, '/api/stats');
    assert.equal(initialStatsResponse.status, 200);
    const initialStats = initialStatsResponse.body;

    const missingTitle = await request(baseUrl, '/api/tasks', 'POST', {
      description: 'This request must be rejected.',
    });
    assert.equal(missingTitle.status, 400);

    const invalidCategory = await request(baseUrl, '/api/tasks', 'POST', {
      title: 'Invalid category test',
      category: 'Not a category',
    });
    assert.equal(invalidCategory.status, 400);

    const uniqueMarker = randomUUID();
    const createdResponse = await request(baseUrl, '/api/tasks', 'POST', {
      title: `CareerSync smoke ${uniqueMarker}`,
      description: `Smoke test marker ${uniqueMarker}`,
      category: 'DSA',
      priority: 'High',
      status: 'Pending',
      dueDate: '2030-01-15T00:00:00.000Z',
    });
    assert.equal(createdResponse.status, 201);
    taskId = createdResponse.body.task._id;
    assert.ok(taskId);

    const listResponse = await request(
      baseUrl,
      `/api/tasks?search=${encodeURIComponent(uniqueMarker)}&category=DSA&priority=High&status=Pending`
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
      createStats.body.categoryStats.find(({ category }) => category === 'DSA').count,
      initialStats.categoryStats.find(({ category }) => category === 'DSA').count + 1
    );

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

    const completedStats = await request(baseUrl, '/api/stats');
    assert.equal(completedStats.status, 200);
    assert.equal(completedStats.body.completed, initialStats.completed + 1);
    assert.equal(completedStats.body.completionPercentage, Math.round(
      ((initialStats.completed + 1) / (initialStats.total + 1)) * 100
    ));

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

    console.log('Backend smoke test passed: health, task CRUD, validation, filters, IDs, 404s, and statistics.');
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
    throw failure;
  }
}

runSmokeTest().catch((error) => {
  console.error(`Backend smoke test failed: ${error.message}`);
  process.exitCode = 1;
});
