/** Deskbound — content & action tables (fiction). */
window.DESKBOUND = {
  brand: "Deskbound",
  tagline: "Two tabs open. One life.",
  maxDay: 14,
  start: {
    cash: 180,
    heat: 8,
    rep: 12,
    stress: 18,
    energy: 5,
    maxEnergy: 5,
    day: 1,
    name: "guest",
  },

  /** Finder-style desktop folders (subset). */
  desktopIcons: [
    { id: "notes", label: "Notes", glyph: "☰" },
    { id: "bank", label: "Bank", glyph: "$" },
  ],

  /** macOS Tahoe Dock apps — Liquid Glass icons. */
  dockApps: [
    { id: "browser", label: "Safari", glyph: "◎" },
    { id: "relay", label: "Relay", glyph: "◌" },
    { id: "discord", label: "Discord", glyph: "◈" },
    { id: "reddit", label: "Reddit", glyph: "◉" },
    { id: "mail", label: "Mail", glyph: "✉" },
    { id: "notes", label: "Notes", glyph: "☰" },
    { id: "bank", label: "Bank", glyph: "$" },
    { id: "sep", label: "", glyph: "" },
    { id: "sleep", label: "Sleep", glyph: "☾" },
  ],

  appTitles: {
    browser: "Safari",
    relay: "Relay Market",
    discord: "Discord",
    reddit: "Reddit",
    mail: "Mail",
    bank: "Bank",
    notes: "Notes",
    sleep: "Sleep",
    finder: "Finder",
  },

  /** Risky money — abstract gray-market fiction, not real instructions. */
  relayListings: [
    {
      id: "proxy-credits",
      title: "Burner proxy credits (bulk)",
      blurb: "Someone needs disposable bandwidth for a weekend. You never ask why.",
      cost: 40,
      risk: "med",
      outcomes: [
        { w: 55, text: "Buyer pays clean. Credits flip overnight.", cash: 95, heat: 9, stress: 4, lean: -2 },
        { w: 25, text: "Half the batch is dead on arrival. Partial refund fight.", cash: 25, heat: 14, stress: 8, lean: -2 },
        { w: 20, text: "Counterparty ghosts. Your escrow timer bleeds out.", cash: -40, heat: 6, stress: 10, lean: -1 },
      ],
    },
    {
      id: "gift-card-dump",
      title: "Gift-card dump (unverified)",
      blurb: "A listing with too many 5-star reviews. Your gut says don't. Your rent says do.",
      cost: 70,
      risk: "high",
      outcomes: [
        { w: 35, text: "Codes clear. You wash the cash through three hop accounts.", cash: 160, heat: 18, stress: 10, lean: -3 },
        { w: 40, text: "Half the codes already burned. You eat the loss quietly.", cash: -70, heat: 12, stress: 12, lean: -2 },
        { w: 25, text: "Vendor was a honeypot thread. Heat spikes. You yank the Relay client.", cash: -70, heat: 28, stress: 16, lean: -3 },
      ],
    },
    {
      id: "courier-drop",
      title: "City drop: sealed USB",
      blurb: "Leave a drive in a library book. Pick up an envelope. Don't open either.",
      cost: 0,
      risk: "med",
      outcomes: [
        { w: 60, text: "Drop goes clean. Envelope is thicker than promised.", cash: 120, heat: 15, stress: 8, lean: -2 },
        { w: 25, text: "Librarian asks what you're looking for. You improvise. Still paid.", cash: 80, heat: 20, stress: 14, lean: -2 },
        { w: 15, text: "Wrong aisle. Wrong eyes. You abort and walk home empty.", cash: 0, heat: 22, stress: 18, lean: -1 },
      ],
    },
    {
      id: "account-farm",
      title: "Aged forum accounts (lot of 12)",
      blurb: "Karma-aged shells for someone else's campaign. You sell the keys, not the speech.",
      cost: 55,
      risk: "low",
      outcomes: [
        { w: 70, text: "Buyer verifies, tips a little. Quiet money.", cash: 110, heat: 7, stress: 3, lean: -1 },
        { w: 20, text: "Two accounts already banned. Price renegotiated down.", cash: 40, heat: 10, stress: 6, lean: -1 },
        { w: 10, text: "Platform flags the lot. Your own main feels warmer.", cash: -55, heat: 16, stress: 9, lean: -2 },
      ],
    },
    {
      id: "flash-escrow",
      title: "Flash escrow dispute flip",
      blurb: "Mediate a Relay spat for a cut. Both sides already hate you.",
      cost: 0,
      risk: "high",
      outcomes: [
        { w: 45, text: "You force a split. Both parties tip to make you go away.", cash: 140, heat: 12, stress: 12, lean: -2 },
        { w: 35, text: "One side dox-threatens you in DMs. You cash out early.", cash: 60, heat: 24, stress: 20, lean: -3 },
        { w: 20, text: "Both sides coordinate. You're the mark. Wallet emptied.", cash: -90, heat: 18, stress: 22, lean: -3 },
      ],
    },
  ],

  discordActions: [
    {
      id: "welcome-wave",
      title: "Welcome the new members",
      blurb: "Twelve joins in an hour. Assign roles, pin the rules, keep it human.",
      energy: 1,
      outcomes: [
        { w: 70, text: "Three people say thanks. The server feels warmer.", rep: 8, stress: -4, cash: 0, lean: 2 },
        { w: 20, text: "A raid bot slips through. You catch it late.", rep: 2, stress: 8, lean: 1 },
        { w: 10, text: "You mis-role someone as staff. Drama channel ignites.", rep: -4, stress: 12, lean: 0 },
      ],
    },
    {
      id: "mod-queue",
      title: "Clear the mod queue",
      blurb: "Spam, bait, and one genuinely confused teen. Sort carefully.",
      energy: 1,
      outcomes: [
        { w: 65, text: "Queue empty. Admins notice. Small stipend hits.", rep: 10, stress: 4, cash: 25, lean: 2 },
        { w: 25, text: "You nuke a post that was satire. Appeals pile up.", rep: -2, stress: 10, lean: 1 },
        { w: 10, text: "You miss a scam link. Three people get phished. Your name is in the autopsy.", rep: -8, stress: 16, lean: 1 },
      ],
    },
    {
      id: "late-dm",
      title: "Answer a late-night crisis DM",
      blurb: "Someone is spiraling. You're not a therapist — but you're online.",
      energy: 1,
      outcomes: [
        { w: 55, text: "You listen, share resources, stay until they sleep. Heavy, good.", rep: 12, stress: 10, lean: 3 },
        { w: 30, text: "They ghost mid-chat. You sit with the unfinished thread.", rep: 4, stress: 8, lean: 2 },
        { w: 15, text: "It was a bait account. Screenshots hit a callout server.", rep: -6, stress: 18, heat: 4, lean: 1 },
      ],
    },
    {
      id: "ban-wave",
      title: "Ban a coordinated troll pack",
      blurb: "Same jokes, same timestamps, three alts. Make the call.",
      energy: 1,
      outcomes: [
        { w: 60, text: "Clean sweep. Chat exhales. Someone tips you coffee money.", rep: 14, stress: 6, cash: 15, lean: 2 },
        { w: 25, text: "You ban one real user by mistake. Public apology time.", rep: -5, stress: 14, lean: 1 },
        { w: 15, text: "Their friends brigade. You lock #general for an hour.", rep: 4, stress: 16, lean: 1 },
      ],
    },
  ],

  redditActions: [
    {
      id: "report-queue",
      title: "Work the report queue",
      blurb: "Rule 1, Rule 4, and a pile of 'this made me mad' reports.",
      energy: 1,
      outcomes: [
        { w: 70, text: "Queue cleared. Automod tuned. Sub feels safer.", rep: 9, stress: 3, lean: 2 },
        { w: 20, text: "You remove a post that hits /r/all. Inbox melts.", rep: 2, stress: 12, lean: 1 },
        { w: 10, text: "You leave up a doxx. Admins pull you into a chat.", rep: -10, stress: 20, lean: 0 },
      ],
    },
    {
      id: "helpful-comment",
      title: "Write a genuinely helpful answer",
      blurb: "A confused OP. You know the answer. Take the time.",
      energy: 1,
      outcomes: [
        { w: 75, text: "Gold-adjacent praise. OP updates: it worked.", rep: 11, stress: -6, lean: 3 },
        { w: 15, text: "Someone argues pedantry for forty comments.", rep: 3, stress: 8, lean: 1 },
        { w: 10, text: "Your advice was outdated. Quietly edit and own it.", rep: 1, stress: 4, lean: 2 },
      ],
    },
    {
      id: "drama-thread",
      title: "De-escalate a drama megathread",
      blurb: "Two camps, one screenshot, zero context. Stickied rules or nuke?",
      energy: 1,
      outcomes: [
        { w: 50, text: "You lock, summarize, reopen with rules. Mods in other subs notice.", rep: 15, stress: 10, lean: 2 },
        { w: 35, text: "You pick a side too early. Half the sub mutes you.", rep: -4, stress: 14, lean: 1 },
        { w: 15, text: "Thread escapes to Twitter. Your username trends for the wrong reason.", rep: -8, stress: 22, heat: 6, lean: 0 },
      ],
    },
    {
      id: "ama-mod",
      title: "Mod an AMA for a community guest",
      blurb: "Keep questions civil, keep the guest talking, keep the clock.",
      energy: 1,
      outcomes: [
        { w: 65, text: "Smooth AMA. Guest tips the mod team.", rep: 12, stress: 4, cash: 40, lean: 2 },
        { w: 25, text: "A gotcha question slips through. Guest ends early.", rep: 2, stress: 12, lean: 1 },
        { w: 10, text: "Brigade hits mid-AMA. You survive, barely.", rep: 5, stress: 18, lean: 1 },
      ],
    },
  ],

  browserActions: [
    {
      id: "micro-gig",
      title: "Take a micro-gig (data labeling)",
      blurb: "Tedious. Honest. Pays like pocket lint.",
      energy: 1,
      outcomes: [
        { w: 80, text: "Four hours compressed into one action. Payday.", cash: 35, stress: 4, lean: 0 },
        { w: 20, text: "Task rejected for 'quality'. You appeal into the void.", cash: 0, stress: 6, lean: 0 },
      ],
    },
    {
      id: "read-news",
      title: "Read the overnight internet",
      blurb: "Raids, bans, a charity drive, a market exit scam headline.",
      energy: 1,
      outcomes: [
        { w: 50, text: "You clock a scam pattern early. Useful later.", stress: -3, rep: 2, lean: 1 },
        { w: 30, text: "Doomscroll tax. Brain fog, slight edge.", stress: 6, lean: 0 },
        { w: 20, text: "A story about a busted drop makes your palms itch.", heat: 2, stress: 4, lean: -1 },
      ],
    },
    {
      id: "freelance-help",
      title: "Help a stranger debug for free",
      blurb: "Stack Overflow vibes in a random Discord you don't mod.",
      energy: 1,
      outcomes: [
        { w: 70, text: "Fixed. They send $10 and a thank-you.", cash: 10, rep: 6, stress: -2, lean: 2 },
        { w: 30, text: "XY problem. You both learn something. No money.", rep: 3, stress: 2, lean: 1 },
      ],
    },
  ],

  mailEvents: [
    {
      id: "bill",
      title: "Utilities + rent slice due",
      body: "Auto-pay failed. Cover it tonight or heat of a different kind.",
      choices: [
        { label: "Pay $90", req: { cash: 90 }, cash: -90, stress: -4, text: "Lights stay on. Boring victory." },
        { label: "Skip (stress up)", cash: 0, stress: 14, heat: 4, text: "Collections whisper. You tell yourself next week." },
      ],
    },
    {
      id: "mod-offer",
      title: "r/CityTech wants a trial mod",
      body: "Active queue, toxic comments, $50/week stipend if you last.",
      choices: [
        { label: "Accept trial", rep: 8, stress: 6, lean: 2, flag: "redditTrial", text: "You're on the roster. Badge feels heavier than expected." },
        { label: "Decline politely", rep: 1, lean: 0, text: "You keep your nights free. For now." },
      ],
    },
    {
      id: "shady-dm",
      title: "Unknown sender: 'need a Relay mule'",
      body: "Flat fee. Same-day. 'No questions. Half upfront.'",
      choices: [
        {
          label: "Take the mule gig (+$)",
          lean: -3,
          resolve: "mule",
        },
        { label: "Delete & report pattern", rep: 4, lean: 2, text: "You forward the pattern to a scam-watch channel. Quiet good." },
        { label: "Ignore", lean: 0, text: "Inbox zero by avoidance." },
      ],
    },
    {
      id: "friend-ask",
      title: "Old friend: 'can you look at this link?'",
      body: "They almost bought gift cards for a 'refund agent'.",
      choices: [
        { label: "Talk them off it", rep: 8, stress: 2, lean: 3, text: "They're embarrassed, safe, and buying you lunch next month." },
        { label: "Shrug — their money", stress: 4, lean: -1, text: "Two days later they text: gone. You don't know what to say." },
      ],
    },
    {
      id: "heat-notice",
      title: "Security newsletter: 'pattern match'",
      body: "Generic warning about Relay-adjacent wallets. Might be nothing. Might not.",
      choices: [
        { label: "Lay low (lose a day of Relay)", flag: "layLow", stress: 4, heat: -6, lean: 1, text: "You close Relay for the night. Paranoia is a skill." },
        { label: "Business as usual", heat: 3, lean: -1, text: "You tell yourself volume protects you." },
      ],
    },
  ],

  nightEvents: [
    {
      when: (s) => s.heat >= 55,
      text: "A knock that isn't a knock — just a notification: 'session anomaly'. You wipe a burner profile.",
      heat: -8,
      stress: 10,
      cash: -20,
    },
    {
      when: (s) => s.rep >= 50 && s.stress >= 40,
      text: "Your mod team sends a care package: funny memes and a $30 gift card. Touching. Exhausting.",
      cash: 30,
      stress: -12,
      rep: 4,
    },
    {
      when: (s) => s.lean <= -8,
      text: "A Relay acquaintance tips you a 'sure thing'. You smell the exit scam from a mile away and pass.",
      stress: -2,
      lean: -1,
    },
    {
      when: (s) => s.lean >= 8,
      text: "Someone you helped last week vouches for you in a private mods Discord. Doors open.",
      rep: 6,
      stress: -4,
    },
    {
      when: () => true,
      text: "The city hums through the window. Tabs stay open while you don't.",
      stress: -2,
    },
  ],

  endings: {
    busted: {
      title: "Burn notice",
      body: "Heat maxed. Accounts locked. The desktop boots to a login you no longer own. The risky path closed itself.",
    },
    burnout: {
      title: "Logged off for good",
      body: "Stress snapped the cord. You leave the mod queue green and the Relay client uninstalled. Silence is the ending.",
    },
    ghost: {
      title: "Ghost protocol",
      body: "Cash thick, reputation thin. You made it through the fortnight as a rumor with a wallet.",
    },
    guide: {
      title: "Trusted hands",
      body: "Servers run cleaner because you showed up. The money was never the point — but the stipend helps.",
    },
    gray: {
      title: "Gray tabs",
      body: "You helped by day and flipped by night. Nobody gets the whole story. That's the point.",
    },
  },

  notesPages: [
    "Deskbound is fiction. Relay is not a real market.",
    "Energy is the real currency. Sleep resets it — and advances the day.",
    "Heat climbs on Relay plays. Reputation climbs when you help and moderate.",
    "Mail is where consequences land. Check it.",
    "You can mix paths. Endings care about your lean.",
  ],
};
