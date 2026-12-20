const { test } = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const { classify, nextVersion, determineVersion } = require('./release-version');

test('classifies PR labels, branch names and breaking commits', () => {
  assert.equal(classify('Merge pull request #1 from alice/feature/example'), 'minor');
  assert.equal(classify('Fix things (#2)', ['semver:major']), 'major');
  assert.equal(classify('Merge pull request #3 from alice/feature/example', ['semver:patch']), 'patch');
  assert.equal(classify('+semver: breaking', ['semver:patch']), 'major');
  assert.equal(classify('ordinary commit'), null);
});

test('uses the highest increment and falls back to a patch', () => {
  assert.equal(nextVersion('1.2.3', []), '1.2.4');
  assert.equal(nextVersion('1.2.3', ['patch', 'minor', 'minor']), '1.4.0');
  assert.equal(nextVersion('1.2.3', ['minor', 'major']), '2.0.0');
  assert.throws(() => nextVersion('1.0.9007199254740991', []), /too large/);
});

test('determines the first release, reruns, and labeled subsequent releases', async () => {
  const directory = mkdtempSync(join(tmpdir(), 'yakuake-release-test-'));
  const original = process.cwd();
  const git = (...args) => execFileSync('git', [
    '-c', 'commit.gpgsign=false', '-c', 'core.hooksPath=/dev/null', ...args,
  ], { stdio: 'ignore' });
  const github = {
    rest: { issues: { listLabelsOnIssue: 'labels' } },
    paginate: async (_method, options) => {
      assert.equal(options.issue_number, 12);
      return [{ name: 'semver:minor' }];
    },
  };
  try {
    process.chdir(directory);
    git('init');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--allow-empty', '-m', 'Initial');
    assert.equal(await determineVersion(github, 'owner', 'repo'), '1.0.0');
    git('tag', '1.0.0');
    assert.equal(await determineVersion(github, 'owner', 'repo'), '1.0.0');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '--allow-empty', '-m', 'Add feature (#12)');
    assert.equal(await determineVersion(github, 'owner', 'repo'), '1.1.0');
    const tree = execFileSync('git', ['mktree'], { input: '', encoding: 'utf8' }).trim();
    const unrelated = execFileSync('git', [
      '-c', 'user.name=Test', '-c', 'user.email=test@example.com',
      'commit-tree', tree, '-m', 'Unrelated',
    ], { encoding: 'utf8' }).trim();
    git('tag', '1.1.0', unrelated);
    await assert.rejects(determineVersion(github, 'owner', 'repo'), /already exists/);
  } finally {
    process.chdir(original);
    rmSync(directory, { recursive: true, force: true });
  }
});
