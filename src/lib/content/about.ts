// What a category or body part is, opened up (owner, Dec 10: "clear descriptions of all categories when they're
// opened, so people know what they're doing"). What it is, what a session looks like, who it's for.
export type About = { what: string; session: string; good: string };

export const CATEGORY_ABOUT: Record<string, About> = {
  strength: {
    what: "Lifting to build muscle and get stronger: barbells, machines, dumbbells, kettlebells, bands or just your body.",
    session: "A warm-up, then 2–4 sections of 2–3 exercises. Do a set, rest, repeat for the rounds shown. Add a little weight or a rep over time. 25–60 minutes.",
    good: "Muscle, strength and stronger bones. Filter by Where for full gym, some gear or no equipment.",
  },
  hiit: {
    what: "Short bursts of hard work with short rests: Tabata, AMRAP (as many rounds as possible), EMOM (every minute on the minute), boot camp and circuits.",
    session: "A warm-up, then rounds like 40 seconds on, 20 off. 15–30 minutes, then a cooldown.",
    good: "Getting fit and burning calories when you're short on time. Low-impact versions skip the jumping.",
  },
  cardio: {
    what: "Steady work for your heart and lungs: running, walking, rowing, cycling, jump rope and step.",
    session: "A walking warm-up, then a steady pace or intervals (easy means you can still talk), then a cooldown. 20–60 minutes.",
    good: "Stamina, heart health and clearing your head. Beginners walk and run in turns.",
  },
  cross: {
    what: "Strength and cardio mixed together: kettlebells, sleds, battle ropes, carries, sandbags and boxing.",
    session: "A warm-up, then rounds of different full-body exercises, each for a set time or reps. 25–45 minutes.",
    good: "Real-world fitness: lifting, carrying, moving in every direction.",
  },
  athletic: {
    what: "Training to be fast and powerful: jumps, sprints, agility drills and quick throws.",
    session: "A good warm-up, then short, fast sets with full rest. Quality over quantity. 20–40 minutes.",
    good: "Speed, power and quick feet for any sport. Start with the basics to learn soft landings.",
  },
  yoga: {
    what: "Moving from pose to pose with your breath: flowing, slow holds, gentle restorative work and breathing.",
    session: "Poses held for a few breaths, slow exercises between them, ending lying down to relax. 10–45 minutes.",
    good: "Flexibility, balance and calm. A mat is all you need.",
  },
  pilates: {
    what: "Slow, controlled mat work for your deep core, glutes and posture, plus exercises that stop you twisting or tipping.",
    session: "Small, careful exercises for the reps shown, breathing out on the hard part. 15–40 minutes.",
    good: "A strong middle, better posture and a happier back. Gentle on joints.",
  },
  mobility: {
    what: "Warm-ups, stretching, joint circles, foam rolling and rest-day recovery.",
    session: "Easy stretches and gentle exercises, held or repeated slowly. Nothing should hurt. 10–25 minutes.",
    good: "Feeling loose, moving better, warming up before training, and rest days that still help.",
  },
  lowimpact: {
    what: "Strength and cardio with no jumping or pounding: kind to knees, backs and every age. Includes Rebuild plans after an injury.",
    session: "Steady exercises, light weights or bands, and walking-style cardio. Rebuild plans come in 3 phases. 15–40 minutes.",
    good: "Active aging, pre and postnatal training, sore joints, and coming back from an injury. Check with a doctor for anything new or serious.",
  },
  adaptive: {
    what: "Workouts for every body: done sitting in a chair or wheelchair, one side at a time, or calm and simple.",
    session: "A seated warm-up, then upper-body, core and cardio rounds. Anything that needs legs says \"if you can\" and can be skipped.",
    good: "Anyone who trains sitting, has a limb difference, is healing a leg injury, or wants a workout at a desk.",
  },
};

export const PART_ABOUT: Record<string, About> = {
  Chest: { what: "Your pecs: the muscles that push things away from you.", session: "Push-ups, presses (dumbbell, barbell or machine) and flys. Most use your shoulders and triceps too.", good: "Pushing strength and a stronger upper body. Pair it with back work to keep your shoulders healthy." },
  Back: { what: "Your lats, upper back and the muscles along your spine: everything that pulls.", session: "Rows, pull-downs and pull-ups, plus hinges for the lower back.", good: "Posture, pulling strength and balancing out chest work." },
  Shoulders: { what: "Your delts: front, side and back, which lift your arms in every direction.", session: "Overhead presses, raises to the front and side, and rear-delt exercises like face pulls.", good: "Broader shoulders and healthier joints for every pressing exercise." },
  Arms: { what: "Biceps (front, bend your elbow), triceps (back, straighten it) and forearms (grip).", session: "Curls, extensions, dips and close-grip push-ups, often paired: one for the front, one for the back.", good: "Stronger, bigger arms and a better grip for everything else." },
  Legs: { what: "Quads (front of the thigh), hamstrings (back) and calves.", session: "Squats, lunges, hinges like deadlifts, and calf raises. One-leg exercises are done on each side: left, then right.", good: "Strength for daily life and sport. Big muscles, so they burn a lot of energy." },
  Glutes: { what: "The muscles of your bum: the strongest in your body, they drive your hips.", session: "Bridges, hip thrusts, kickbacks and side exercises with a band. Squeeze at the top of each rep.", good: "Hip strength, a healthier lower back, and running and jumping power." },
  Core: { what: "Your abs, obliques (the sides) and the deep muscles that brace your middle.", session: "Planks and holds (timed), crunches and leg raises (reps), and twists for the sides.", good: "A stable middle that protects your back on every lift. Abs show when body fat is low; training them makes them strong." },
  "Upper body": { what: "Everything above your waist: chest, back, shoulders and arms.", session: "A push, a pull and a shoulder or arm exercise. Pushing and pulling in the same workout keeps things balanced.", good: "A stronger upper body in one session, or an upper/lower split with leg days in between." },
  "Lower body": { what: "Your legs and glutes: quads, hamstrings, calves and hips.", session: "A squat, a hinge like a deadlift or bridge, a lunge and a calf or glute exercise.", good: "Strength for walking, stairs, sport and jumping. Big muscles, so they burn a lot of energy." },
  "Full body": { what: "Every major muscle group in one workout.", session: "A mix of a push, a pull, a leg exercise and a core exercise, often as a circuit.", good: "Training 2–3 times a week, or when you want one workout to cover everything." },
};

// Why it matters (owner, Dec 12, round 24): every body part and style says why it's worth your time, for a long,
// healthy life, your mood and everyday living. Plain words, 8th-grade level, no medical promises.
export const WHY: Record<string, string> = {
  // Body parts and groups
  Chest: "A strong chest helps you push: getting up off the floor, opening heavy doors, lifting things overhead. It also keeps your shoulders steady as you age.",
  Back: "Your back holds you up all day. A strong back helps your posture, makes lifting safer, and can ease the stiffness that comes from sitting.",
  Shoulders: "Your shoulders move in more ways than any other joint. Keeping them strong helps you reach, carry and lift for years without pain.",
  Arms: "Strong arms and a good grip make daily life easier: carrying groceries, picking up kids, opening jars. Grip strength is linked with staying independent as you get older.",
  Legs: "Your legs carry you everywhere. Strong legs help with stairs, balance and getting up from a chair, and they're key to staying active and steady for life.",
  Glutes: "Your glutes are the biggest muscles you have. Strong glutes protect your lower back and knees and power walking, running and climbing.",
  Core: "Your core connects everything. A strong middle helps your balance, protects your back and makes every other exercise feel more solid.",
  "Full body": "Training everything at once saves time and builds strength you actually use. Moving your whole body is one of the best things you can do for your energy and mood.",
  "Upper body": "A strong upper body helps you push, pull, carry and reach. It keeps everyday jobs easy and your shoulders healthy over the years.",
  "Lower body": "Strong legs and hips keep you moving, balanced and independent. They help with stairs, sports and getting up off the floor at any age.",
  // Styles
  strength: "Strength training builds muscle and stronger bones, which we naturally lose with age. It helps you stay capable and independent, and many people feel calmer and more confident.",
  hiit: "Short, hard bursts get your heart and lungs fit in little time. A quick session can lift your energy and mood for the rest of the day.",
  cardio: "Cardio trains your heart and lungs. Regular cardio is one of the best habits for a long, healthy life, and it can help with stress and sleep.",
  cross: "Mixing strength and cardio builds fitness you can use anywhere. It keeps workouts fresh, so it's easier to keep showing up.",
  athletic: "Speed, power and agility help you react fast, whether that's in a game or catching your balance. Training them keeps you quick as you get older.",
  yoga: "Yoga builds flexibility, balance and calm. Slow breathing and stretching can help with stress, sleep and stiff joints.",
  pilates: "Pilates builds a strong, steady core and good posture. It's gentle on joints and helps your back and hips feel better day to day.",
  mobility: "Mobility keeps your joints moving the way they should. A few minutes a day can ease stiffness, help you recover and lower your chances of getting hurt.",
  lowimpact: "Low-impact workouts let you get stronger and fitter while being kind to your joints. They're a great way to start, come back after a break, or keep going for life.",
  women: "Strong glutes and legs protect your back and knees, and lifting builds strong bones, which matters more as we age. Lifting won't make you bulky; it builds strength and shape.",
  adaptive: "Movement is for every body. Seated and adaptive workouts build strength, lift your mood and keep you independent, whatever your starting point.",
};

/** Learn articles behind each "Why it matters" (owner, Dec 12: find out why these things are important). */
export const READ: Record<string, string[]> = {
  Chest: ["groups", "why"], Back: ["groups", "lift"], Shoulders: ["groups", "warm"], Arms: ["groups", "split"], Legs: ["groups", "lift"],
  Glutes: ["tone", "bulky"], Core: ["spot", "groups"], "Full body": ["often", "split"], "Upper body": ["split", "groups"], "Lower body": ["split", "lift"],
  strength: ["build", "strong"], hiit: ["hiit", "warm"], cardio: ["often", "water"], cross: ["often", "overload"], athletic: ["warm", "sleep"],
  yoga: ["restday", "sore"], pilates: ["form", "spot"], mobility: ["warm", "sore"], lowimpact: ["rehab-phases", "rehab-pain"], adaptive: ["slow", "often"],
  women: ["bulky", "tone"],
};
