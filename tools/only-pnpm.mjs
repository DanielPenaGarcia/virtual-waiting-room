// Runs on "preinstall". Blocks npm and yarn: this repository uses pnpm only.
const agent = process.env.npm_config_user_agent ?? '';
if (!agent.startsWith('pnpm/')) {
  console.error(
    '\nThis repository uses pnpm. Run "corepack enable", then "pnpm install".\n',
  );
  process.exit(1);
}
