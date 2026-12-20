const { execFileSync } = require('node:child_process');

const semver = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

function classify(subject, labels = []) {
  if (/\+semver/i.test(subject) && /major|breaking/i.test(subject)) return 'major';
  const normalized = labels.map((label) => label.toLowerCase().replaceAll(' ', ''));
  if (normalized.some((label) => /^semver[:-](major|breaking)$/.test(label))) return 'major';
  if (normalized.some((label) => /^semver[:-]minor$/.test(label))) return 'minor';
  if (normalized.some((label) => /^semver[:-]patch$/.test(label))) return 'patch';
  const branch = subject.match(/^Merge pull request #\d+ from [^/]+\/([^/]+)\//i)?.[1]?.toLowerCase();
  if (branch === 'feature' || branch === 'enhancement') return 'minor';
  if (['fix', 'bugfix', 'hotfix', 'ops'].includes(branch)) return 'patch';
  return null;
}

function nextVersion(previous, increments) {
  const parts = previous.split('.').map(Number);
  if (parts.some((part) => !Number.isSafeInteger(part))) throw new Error('Version component is too large');
  const [major, minor, patch] = parts;
  let result;
  if (increments.includes('major')) result = [major + 1, 0, 0];
  const minorCount = increments.filter((value) => value === 'minor').length;
  if (!result && minorCount) result = [major, minor + minorCount, 0];
  const patchCount = increments.filter((value) => value === 'patch').length;
  if (!result) result = [major, minor, patch + Math.max(patchCount, 1)];
  if (result.some((part) => !Number.isSafeInteger(part))) throw new Error('Version component is too large');
  return result.join('.');
}

async function determineVersion(github, owner, repo) {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
  const head = git('rev-parse', 'HEAD');
  const tags = git('tag', '--merged', 'HEAD', '--list').split('\n').filter((tag) => semver.test(tag));
  tags.sort((a, b) => {
    const left = a.split('.').map(Number);
    const right = b.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      if (!Number.isSafeInteger(left[i]) || !Number.isSafeInteger(right[i])) throw new Error('Version component is too large');
      if (left[i] !== right[i]) return right[i] - left[i];
    }
    return 0;
  });
  const previous = tags[0];
  if (!previous) {
    if (git('tag', '--list', '1.0.0')) throw new Error('Tag 1.0.0 already exists on another commit');
    return '1.0.0';
  }
  if (git('rev-list', '-n', '1', previous) === head) return previous;

  const history = git('log', '--format=%s', `${previous}..HEAD`);
  const increments = [];
  for (const subject of history.split('\n')) {
    const number = subject.match(/^Merge pull request #(\d+)/)?.[1] || subject.match(/\(#(\d+)\)$/)?.[1];
    let labels = [];
    if (number && !(/\+semver/i.test(subject) && /major|breaking/i.test(subject))) {
      const results = await github.paginate(github.rest.issues.listLabelsOnIssue, {
        owner, repo, issue_number: Number(number), per_page: 100,
      });
      labels = results.map((label) => label.name);
    }
    increments.push(classify(subject, labels));
  }
  const version = nextVersion(previous, increments);
  const allTags = git('tag', '--list', version);
  if (allTags) throw new Error(`Tag ${version} already exists on another commit`);
  return version;
}

module.exports = { classify, nextVersion, determineVersion };
