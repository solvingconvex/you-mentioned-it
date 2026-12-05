import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

const REGION = 'asia-southeast1';
const SERVICE = 'you-mentioned-it';
const SECRET = 'gemini-api-key';
const settings = { ...(existsSync('.env') && parseEnv(readFileSync('.env', 'utf8'))), ...process.env };

function gcloud(args, { quiet = true } = {}) {
  const { status, stdout } = spawnSync('gcloud', args, {
    encoding: 'utf8',
    shell: process.platform === 'win32',
    stdio: ['inherit', quiet ? 'pipe' : 'inherit', quiet ? 'pipe' : 'inherit'],
  });
  return { ok: status === 0, text: (stdout ?? '').trim() };
}

function stop(message) {
  console.error(message);
  process.exit(1);
}

function need(args, problem) {
  console.log(`gcloud ${args.slice(0, 3).join(' ')}`);
  if (!gcloud(args, { quiet: false }).ok) stop(problem);
}

if (!gcloud(['--version']).ok) stop('Install the Google Cloud CLI: https://cloud.google.com/sdk/docs/install');
if (!gcloud(['auth', 'list', '--filter=status:ACTIVE', '--format=value(account)']).text) stop('Sign in: gcloud auth login');
const project = gcloud(['config', 'get-value', 'project']).text;
if (!project || project === '(unset)') stop('Choose a project: gcloud config set project YOUR_PROJECT');

const services = ['run', 'cloudbuild', 'artifactregistry', 'secretmanager', 'storage'].map((name) => `${name}.googleapis.com`);
need(['services', 'enable', ...services], 'Could not turn on the services. Check that the project has billing.');

const bucket = `${project.replace(/[^a-z0-9-]/g, '-')}-you-mentioned-it`;
if (!gcloud(['storage', 'buckets', 'describe', `gs://${bucket}`]).ok)
  need(
    ['storage', 'buckets', 'create', `gs://${bucket}`, `--location=${REGION}`, '--uniform-bucket-level-access', '--public-access-prevention'],
    'Could not create the private bucket.',
  );

if (!gcloud(['secrets', 'describe', SECRET]).ok)
  stop(`Save your Gemini API key, then run this again. This asks for the key and stores it:

  gcloud secrets create ${SECRET} --replication-policy=automatic --data-file=-

Paste the key, press Enter, then Ctrl+Z and Enter on Windows or Ctrl+D on Mac and Linux.`);

const number = gcloud(['projects', 'describe', project, '--format=value(projectNumber)']).text;
const member = `--member=serviceAccount:${number}-compute@developer.gserviceaccount.com`;
need(
  ['secrets', 'add-iam-policy-binding', SECRET, member, '--role=roles/secretmanager.secretAccessor', '--format=none'],
  'Could not let the app read the key.',
);
need(
  ['storage', 'buckets', 'add-iam-policy-binding', `gs://${bucket}`, member, '--role=roles/storage.objectUser', '--format=none'],
  'Could not let the app use the bucket.',
);
need(
  ['projects', 'add-iam-policy-binding', project, member, '--role=roles/run.builder', '--condition=None', '--format=none'],
  'Could not let Cloud Build build the app.',
);

const env = {
  DATA_DIR: '/data',
  TIME_ZONE: settings.TIME_ZONE || 'Asia/Singapore',
  HOME_AREA: (settings.HOME_AREA || 'Singapore').replace(/[^\p{L}\p{N}-]+/gu, '-'),
};
need(
  [
    'run', 'deploy', SERVICE, '--source', '.', '--region', REGION, '--allow-unauthenticated',
    '--min-instances', '1', '--max-instances', '1', '--no-cpu-throttling', '--memory', '1Gi', '--timeout', '3600',
    '--execution-environment', 'gen2',
    '--set-secrets', `GEMINI_API_KEY=${SECRET}:latest`,
    '--set-env-vars', Object.entries(env).map((pair) => pair.join('=')).join(','),
    '--add-volume', `name=data,type=cloud-storage,bucket=${bucket}`,
    '--add-volume-mount', 'volume=data,mount-path=/data',
  ],
  'The deploy failed. The messages above say why.',
);
