import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import argon2 from 'argon2';
import { loadEnv } from '../config/env';
import { connectDatabase } from '../config/db';
import { UserModel } from '../modules/auth/user.model';
import { normalizeEmail } from '../lib/reference';
import { ensureAllIndexes } from './seed';

async function main() {
  const env = loadEnv();
  if (env.DB_MODE === 'memory') {
    console.log('Note: DB_MODE=memory creates a disposable admin automatically when running `npm run dev`.');
    console.log('Use `npm run admin` when DB_MODE=atlas to configure the persistent administrator.');
    return;
  }

  const db = await connectDatabase(env);
  const rl = readline.createInterface({ input, output });
  try {
    await ensureAllIndexes();
    const existing = await UserModel.findOne({ role: 'admin' }).lean();
    if (existing) {
      console.log(`An administrator account already exists (${existing.email}).`);
      const answer = (await rl.question('Reset its password? (yes/no): ')).trim().toLowerCase();
      if (answer !== 'yes') {
        console.log('No changes made.');
        return;
      }
      const newPassword = (await rl.question('Enter new password (min 4 characters): ')).trim();
      if (newPassword.length < 4) {
        throw new Error('Password must be at least 4 characters.');
      }
      const passwordHash = await argon2.hash(newPassword, { type: argon2.argon2id });
      await UserModel.updateOne({ _id: existing._id }, { $set: { passwordHash }, $inc: { version: 1 } });
      console.log('Administrator password updated.');
    } else {
      const name = (await rl.question('Admin display name [MÉLORA Administrator]: ')).trim() || 'MÉLORA Administrator';
      const rawEmail = (await rl.question('Admin email: ')).trim();
      const email = normalizeEmail(rawEmail);
      const password = (await rl.question('Admin password (min 4 characters): ')).trim();
      if (!email || password.length < 4) {
        throw new Error('Provide an email or username and a password of at least 4 characters.');
      }
      const passwordHash = await argon2.hash(password, { type: argon2.argon2id });
      await UserModel.create({ name, email, passwordHash, role: 'admin', active: true });
      console.log(`Administrator account created for ${email}.`);
    }
  } finally {
    rl.close();
    await db.close();
  }
}

main().catch((err) => {
  console.error('Admin setup failed:', err instanceof Error ? err.message : err);
  process.exit(1);
});
