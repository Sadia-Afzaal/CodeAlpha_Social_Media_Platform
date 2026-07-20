function publicUser(user) {
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidUsername(username) {
  return /^[a-zA-Z0-9._]{3,20}$/.test(username);
}

module.exports = { publicUser, isValidEmail, isValidUsername };
