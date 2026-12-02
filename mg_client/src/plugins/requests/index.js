const axios = require("axios");

const getRootUrl = () => `http://${window.location.host}/mocking_G`;

function get(path, params) {
  const from = `${getRootUrl()}${path}`;
  const query = { params };

  return axios.get(from, query);
}

function getUrl(path, params = {}) {
  const query = new URLSearchParams(params).toString();
  return `${getRootUrl()}${path}${query ? `?${query}` : ""}`;
}

export { get, getUrl };
