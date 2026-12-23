# The Ply agent

Ask for things without leaving Ply. The agent sits beside the page you have open, and it can find, write and change your work.

## Connect your provider

It runs on your own AI account. Only Anthropic works for now.

1. Make a key at [platform.claude.com](https://platform.claude.com/settings/keys).
2. In Ply, open Settings, then **Ply agent**.
3. Paste the key and choose **Connect**. Ply checks that it works before saving it.

You pay Anthropic directly for what you use. Ply locks the key away on the server and never shows it again.

## Pick a model

The name next to the send button shows which model answers you. Choose it to pick another one, even in the middle of a chat. Ply remembers your choice, and everyone picks their own.

| Model      | Good for                                             |
| ---------- | ---------------------------------------------------- |
| Fable 5.2  | The hardest work. It costs the most                  |
| Opus 5.6   | Bigger jobs that need care. Ply starts with this one |
| Sonnet 5.6 | Most things, at half the price of Opus               |
| Haiku 5.5  | Quick questions. It costs the least                  |

Anthropic keeps what you send to Fable and Opus for 30 days. If your Anthropic account is set up to keep nothing, pick Sonnet or Haiku. When Fable, Opus or Sonnet turns a question down, Anthropic may let another Claude model answer it.

## Ask

Press `⌘J`, or `Ctrl J`, or choose **Ask Ply** at the top of any page. Press it again to close.

It knows which page you have open, so "this note" and "this issue" work:

- "Turn the open items here into issues."
- "What's waiting for me, and what should I do first?"
- "Give this to Theo and say the design is ready."
- "Group the ideas on this board, and draw arrows between the steps."
- "Write a note that sums up what we finished this week."

The chat is yours alone, and stays until you start a new one with **+**.

## Add files

Choose the paperclip, paste, or drop files on the chat, and say what you want done with them:

- "Turn the bugs in this spreadsheet into issues."
- "What's wrong in this screenshot?"
- "Sum up this PDF in a note."
- "Write an issue for the bug in this screen recording."

You can add up to 10 files at a time, 30 MB together.

| Files                                                    | How Claude reads them                    |
| -------------------------------------------------------- | ---------------------------------------- |
| Pictures, also HEIC photos from an iPhone and TIFF scans | It looks at them                         |
| Video: MP4, MOV and WebM                                 | It looks at nine stills with their times |
| PDF                                                      | It reads the text and looks at the pages |
| Text, Markdown, CSV and code                             | It reads them                            |
| Word, Excel, PowerPoint, ZIP and everything else         | It opens them with code at Anthropic     |

Big pictures are made smaller first. A PDF can't have a password. Long text, over 200 KB, is opened with code too. Of a TIFF with several pages, Claude sees the first.

A video stays on your computer and can be any size. Only the stills are sent. Whether it opens depends on your browser, and an MP4 works almost everywhere. Claude can't listen to sound.

## What it can do

It can do what [connected apps](ai-apps.md) can. It works as you and sees only what you see. History says "with Ply agent" next to your name.

It always asks before it deletes something or marks it as done. To approve everything it changes, turn on **Ask before every change** in Settings.

## Share your key

Turn on **Let everyone use it** in Settings, and people in your workspace can use the agent without a key of their own. They can't see your key, and what they ask adds to your bill, with whichever model they pick. Someone who connects their own key uses that instead.

## What Anthropic gets

Ply sends Anthropic what you ask, the page you have open, and whatever the agent reads to answer you. With a shared key, that goes through the account of the person who shares it. Nothing is sent until you ask.

Files you add go to Anthropic too. The ones Claude opens with code are stored in the Anthropic account behind the key, where others who use that account may be able to reach them. Ply deletes them there when you start a new chat, and otherwise they disappear after 90 days. Running code can add a little to your Anthropic bill, and it doesn't work if your account is set up to keep nothing.

## Remove your key

Choose **Remove** in Settings. The agent stops working for you, and for everyone you shared it with. When someone leaves the workspace, their key and chat are deleted.
