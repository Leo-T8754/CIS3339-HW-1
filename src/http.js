export async function apiRequest(path, { method = 'GET', body } = {}) {
  const options = { method };
  if (body !== undefined) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch('/api' + path, options);
  } catch {
    throw new Error('Could not reach the server. Check that the app is running and try again.');
  }

  if (!response.ok) {
    const problem = await response.json().catch(() => ({}));
    throw new Error(problem.error || 'The request could not be completed. Please try again.');
  }

  if (response.status === 204) return;
  return response.json();
}
