const ok = (data, message = "OK") => ({ success: true, message, data });
const fail = (errorCode, message) => ({ success: false, message, errorCode });
module.exports = { ok, fail };
