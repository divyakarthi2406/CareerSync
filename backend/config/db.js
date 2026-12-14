const dns = require('node:dns');
const mongoose = require('mongoose');

mongoose.connection.on('error', (error) => {
  console.error('MongoDB connection error:', error.name);
});

async function connectDB() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  const dnsServers = process.env.DNS_SERVERS;

  if (!uri) {
    throw new Error('MONGO_URI or MONGODB_URI must be configured.');
  }

  if (dnsServers && dnsServers.trim()) {
    const servers = dnsServers.split(',').map((server) => server.trim());

    if (servers.some((server) => !server)) {
      throw new Error('DNS_SERVERS must be a comma-separated list of DNS server addresses.');
    }

    try {
      dns.setServers(servers);
    } catch {
      throw new Error('DNS_SERVERS contains an invalid DNS server address.');
    }
  }

  try {
    await mongoose.connect(uri);
    console.log('MongoDB connected.');
  } catch (error) {
    console.error('MongoDB connection failed:', error.name);
    throw new Error('Unable to connect to MongoDB.');
  }
}

module.exports = connectDB;
