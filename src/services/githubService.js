import { Octokit } from "octokit";

// Helper functions for safe base64 encoding/decoding of unicode
function utf8ToBase64(str) {
  return btoa(encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, function(match, p1) {
    return String.fromCharCode('0x' + p1);
  }));
}

function base64ToUtf8(str) {
  return decodeURIComponent(atob(str).split('').map(function(c) {
    return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
  }).join(''));
}

export const getDatabase = async (token, owner, repo) => {
  const octokit = new Octokit({ auth: token });
  try {
    const response = await octokit.rest.repos.getContent({
      owner,
      repo,
      path: 'db.json',
    });
    
    // File content is base64 encoded
    const content = base64ToUtf8(response.data.content);
    return { data: JSON.parse(content), sha: response.data.sha };
  } catch (error) {
    if (error.status === 404) {
      // File doesn't exist yet, return null data to indicate initialization needed
      return { data: null, sha: null };
    }
    throw error;
  }
};

export const updateDatabase = async (token, owner, repo, data, sha, message = 'Update database') => {
  const octokit = new Octokit({ auth: token });
  
  const content = utf8ToBase64(JSON.stringify(data, null, 2));
  
  const params = {
    owner,
    repo,
    path: 'db.json',
    message,
    content,
  };
  
  if (sha) {
    params.sha = sha;
  }
  
  const response = await octokit.rest.repos.createOrUpdateFileContents(params);
  return response.data.content.sha;
};
