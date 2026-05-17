import { CLI } from "./routes/cli";

const cli = new CLI();
cli.start().catch(console.error);