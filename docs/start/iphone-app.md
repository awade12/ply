# Ply on your iPhone

The iPhone app is for taking your turn while you're away from your desk. You see what needs you, do it or pass it on, write down new issues, read notes and ask Ply.

The app isn't in the App Store yet. Until then, you [build it yourself](#build-it) on a Mac.

## Sign in

1. Type the address you open Ply at, like `ply.example.com`.
2. Sign in the way you do in the browser, then choose **Continue**.

The app stays signed in. To sign out, tap your picture at the top of **Your move**.

Your Ply has to be version 1.4 or newer.

## What you can do

- **Your move** shows everything waiting for you, longest wait first. Swipe an issue to the left to pass it.
- **Work** shows a team's issues. Tap the team's name to switch teams, or the magnifying glass to search.
- **Cycles** are in Work too. Tap the cycle above the issues to see how far it is, add issues or finish it.
- **Sort** goes through new issues one at a time. Give each one to someone, put it in the cycle, leave it for later or close it. Undo takes back the last one. It's in Work while there's something to sort.
- **Projects** shows how each one is going, who has the next move, and its docs. They're in Work too.
- **The plus** writes a new issue, with a person, a date, labels, lists and pictures. Where a picture was taken is left out when you add it.
- **Notes** has your workspace's notes. Search them, open one to read it, and tap the words to change them. Pages can have pages inside.
- **Ask Ply** answers questions and gets things done for you. Type, or tap the microphone on the keyboard and talk. Tap the paperclip to add photos and files. Videos can only be added in the browser. It asks before it deletes anything. It needs [your own key](../connect/ply-agent.md), which you add in the browser.
- **An issue** shows its text, files and history. Change its status, priority and date, check off tasks, comment, pass it or mark it as done. Tap the title or the text to change it.

Changes from other people show up while the app is open.

## Share something to Ply

In Photos, Safari, Mail or any other app, tap the share button and choose **Ply**. A new issue opens with the picture, link or text already in it. Nothing is saved until you send it.

If Ply isn't in the row of apps, swipe to the end of it, tap **More** and turn Ply on.

You can share up to 6 pictures at once. Ply doesn't open links you share, so you write the title yourself.

## Hear about your next move

Tap **Turn on notifications** on **Your move**. Your iPhone then tells you when something becomes your move, when someone mentions you, and in the morning when something is due. Tap the message to open the issue.

To turn them off, tap your picture at the top of **Your move**, then **Notifications**. Signing out stops them too.

If the app doesn't offer them, the person who hosts your Ply still has to [set them up](host-it-yourself.md#notifications-on-iphones).

## Write in issues and notes

Tap where you want to write and type. What you write is saved as you go.

- **Type `/`** or tap the plus above the keyboard to add a heading, a list, a checklist, a picture or a link. In a note you can add an issue too.
- **Select words** to make them bold, slanted or crossed out, or to turn them into a link. In a note you can also make an issue from them.
- **Start a line** with `#` and a space for a heading, `-` for a list, `1.` for a numbered list or `[]` for a checkbox.
- **Tap a link** to open it. Tap beside it to write there.
- **Tap the x** on a picture or an issue to take it out while you're writing.

Boards and settings are in the browser for now. To get there from an issue or a note, open its `…` menu.

## Without a connection

The app opens with what it last loaded, including the issues that wait for you. A line above the buttons says when your Ply can't be reached.

You can keep working. Change or pass an issue, comment, write a new issue with pictures, or change a note you opened before. The phone keeps it, also when you close the app, and sends it when your Ply answers again.

- If someone else changed the same note in the meantime, the app asks which version to keep.
- New notes, search and Ask Ply need a connection.
- Signing out throws away what wasn't sent. The app asks first.

## Put it on your Lock Screen

Hold your finger on the Lock Screen, choose **Customize**, tap the space for widgets and pick **Ply**. It shows how many things need you, and never what they are.

The number is right whenever you've just used the app. While the app is closed, your iPhone updates it now and then, so it can be behind.

## Build it

You need a Mac with Xcode, and [Ply's code](../build/run-it-locally.md) with `pnpm install` done.

To try it in a simulator:

```bash
pnpm --filter @tracker/mobile ios
```

To put it on your own iPhone, connect the phone and turn on Developer Mode in its settings. Then run:

```bash
pnpm --filter @tracker/mobile ios --device --configuration Release
```

Xcode needs your Apple account to do this, and a name for the app that nobody else uses. Change `bundleIdentifier` in `apps/mobile/app.json` to one of your own.

With a free account, the app stops opening after 7 days and has to be put on the phone again. Free accounts can't have notifications either, so take `"expo-notifications"` out of `plugins` in the same file first.

To share the app with your team, you need a paid Apple Developer account. Prepare the Xcode project first:

```bash
pnpm --filter @tracker/mobile exec expo prebuild --platform ios --clean
```

Open `apps/mobile/ios/Ply.xcworkspace` in Xcode and choose your team under **Signing & Capabilities** for each of the three targets. Then choose **Product**, **Archive** and **Distribute App**. Apple puts the build in TestFlight, where you invite people.
