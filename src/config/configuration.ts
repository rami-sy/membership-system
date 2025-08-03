export default () => ({
  port: parseInt(process.env.PORT || '3000', 10),
  database: {
    uri:
      process.env.MONGODB_URI || 'mongodb://localhost:27017/membership-system',
  },
  jwt: {
    secret: process.env.JWT_SECRET || 'default-secret-key',
    expiresIn: process.env.JWT_EXPIRATION || '24h',
  },
  bcrypt: {
    rounds: parseInt(process.env.BCRYPT_ROUNDS || '12', 10),
  },
});
