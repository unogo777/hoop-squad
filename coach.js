// Correct choice first. Shuffle a copy for display so the answer key stays intact.
(() => {
  const [,wing,third]=hoopRoster.white;
  const drills = "https://www.australia.basketball/news/4246422/new-parents-guide-to-the-first-weeks-of-training";
  const rules = "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-v1-1.pdf";
  window.coachPlays = [
    {
      title: "Find a teammate",
      question: `You’re guarded. ${wing} has space. What gives the team a better shot?`,
      choices: [`Pass to ${wing}`, "Shoot over the defender"],
      good: `You spotted ${wing}! Your pass set up an easy shot.`,
      retry: "A defender can block your shot. Who has room to shoot?",
      source: drills
    },
    {
      title: "Travelling",
      question: "You catch the ball standing still. How can you run to the hoop?",
      choices: ["Start dribbling, then run", "Run a few steps, then dribble"],
      good: "You bounced the ball as you ran. That’s dribbling!",
      retry: "Running while holding the ball is travelling. Start your dribble first.",
      source: rules + "#page=30"
    },
    {
      title: "Lift a teammate",
      question: `${third} misses a shot and looks sad. What could you say?`,
      choices: [`“Good try, ${third}! Keep going!”`, "“Let me shoot next time.”"],
      good: `You cheered for ${third} after a miss. That can help a teammate try again.`,
      retry: "Everyone misses sometimes. What would you like to hear after a miss?",
      source: "https://raisingchildren.net.au/school-age/play-media-technology/active-play/sport-positive-attitude"
    },
    {
      title: "Double dribble",
      question: `You stop dribbling and hold the ball in both hands. ${third} is open. Now what?`,
      choices: [`Pass to ${third}`, "Start dribbling again"],
      good: "Nice pass! Once you finish a dribble, look for a pass or a shot.",
      retry: "Starting another dribble now is a double dribble. Look for your teammate.",
      source: rules + "#page=30"
    },
    {
      title: "Find space",
      question: `You pass to ${wing}. Where can you go to get a pass back?`,
      choices: ["Run to an open spot", `Stand right next to ${wing}`],
      good: `Now ${wing} has room to move and a teammate to pass to!`,
      retry: `Standing too close brings your defender to ${wing}. Look for space.`,
      source: drills
    },
    {
      title: "Fair defence",
      question: "You’re in front of a player about to shoot. How can you guard them?",
      choices: ["Put your hands straight up", "Push their arm away"],
      good: "Hands straight up! You made the shot harder without touching the shooter.",
      retry: "Pushing is a foul. Try to block the shot without touching the player.",
      source: rules + "#page=38"
    },
    {
      title: "Throw-in",
      question: "The ball went out. The ref gives you a throw-in. How do you start?",
      choices: ["Pass from outside the line", "Step onto the court, then pass"],
      good: "You passed the ball in! Now you can step onto the court to help.",
      retry: "Keep your feet outside the court until you let go of the ball.",
      source: rules + "#page=23"
    },
    {
      title: "A tough call",
      question: "The ref says it’s their ball. You think it’s yours. What can you do?",
      choices: ["Take a breath and get ready", "Hold the ball and argue"],
      good: "You stayed calm. At the break, ask your coach, “Can you explain that call?”",
      retry: "It’s OK to feel upset. Take a slow breath and let the other team play.",
      source: "https://basketballwa.asn.au/wp-content/uploads/2017/05/Member-Protection-Policy.pdf#page=22"
    }
  ];
})();
