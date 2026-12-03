# Keg Float helper for Claude and ChatGPT

A free AI helper that walks you through setting up Keg Float one step at a time, fixes errors, and helps with the job itself. Use whichever AI you already have.

## Claude (claude.ai, any plan that has Skills)

1. Download **[keg-float-claude-skill.zip](../dist/keg-float-claude-skill.zip)** (click it, then the **Download raw file** button).
2. In Claude, open **Settings → Capabilities**, find **Skills**, click **Upload skill**, and pick the zip.
3. Start a chat and say: *"Help me set up Keg Float."*

Claude uses the skill on its own whenever you mention Keg Float.

## ChatGPT (a custom GPT you make in 2 minutes)

You need a ChatGPT plan that can create GPTs.

1. Go to **[chatgpt.com/gpts/editor](https://chatgpt.com/gpts/editor)** and click **Configure**.
2. Fill in:
   - **Name:** Keg Float helper
   - **Description:** Tracks kegs out at every account, deposits and days out, and writes the chase messages.
   - **Instructions:** open **[instructions.md](chatgpt/instructions.md)**, click **Copy raw file**, and paste.
   - **Conversation starters:**
     - Help me set up Keg Float
     - Turn my delivery log into Moves rows
     - Write a message asking for our empties back
     - Help me write a keg deposit policy
   - **Knowledge:** upload this repo's [README.md](../README.md) (download it first).
   - **Capabilities:** tick **Code Interpreter & Data Analysis** (so it can read a file you upload). Web search is not needed.
3. Click **Create**. Choose **Only me** or **Anyone with the link**.

## What the helper will and won't do

- It walks you through each step and waits for you.
- It reads error messages and tells you the fix.
- It never asks for passwords or access tokens. If you paste one, it tells you to replace it.
- It doesn't give legal or tax advice.
