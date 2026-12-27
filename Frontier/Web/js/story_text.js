'use strict';
/* story_text.js: the writing. Loaded just before levels.js.

   House style: plain words, short sentences, one idea per line. Every line has to make sense on its own to someone who has
   never read anything about the game. Never name a person, place or event the player has not been told about.
   Vane's own lines are NOT in this file: they show exactly as written in saga_play.js.

   How it works. Tables that hold text (LORE, INTRO, LANDMARKS, TOOLS, CREATURES, VILLAGERS...) are patched in place at load.
   Text built inside functions is swapped on its way to the screen: say(), banner(), toast(), floatText(), storyCards(),
   objective() and openPanel() are wrapped, and look the original words up in the tables below. An original line that is
   not in a table is shown unchanged, so nothing can go missing if another file's wording changes.
   STORY.keys lists every original line this file expects to find; check_story.py reports any that no longer exist. */

const STORY = { keys: [] };
{
  const F = () => S.flags;
  /** How far the story has come: 0 start, 1-4 Stones fixed, 5 Stones stolen, 6 blade in hand, 7 over. */
  const stage = STORY.stage = () => { const f = F(); return f.won ? 7 : S.tools.dawn ? 6 : f.stolen ? 5 : f.mountDone ? 4 : f.coastDone ? 3 : f.desertDone ? 2 : f.bossDead ? 1 : 0; };
  /** From a table keyed by stage, the entry for the latest stage reached. */
  const now = (t) => { let k = 0; const s = stage(); for (const q of Object.keys(t)) if (+q <= s && +q >= k) k = +q; return t[k]; };
  /** One line at a time from the current stage's list, in order. */
  const turn = (id, t) => { const l = now(t), f = F(), k = 'stn_' + id; f[k] = (f[k] || 0) + 1; return l[(f[k] - 1) % l.length]; };

  // =================================================================================================================
  // 1. Tables
  // =================================================================================================================

  // ---------- The legend at the fire ----------
  [
    'Odo tells the story by the fire. "Long ago, five guardian spirits looked after this land. Each one put its power into a great stone. We call them the Humming Stones, because they hum one clear note."',
    '"Then a thief tried to take all that power for himself. The guardians could not destroy him, so they put him to sleep behind a great door in the mountains. The old stories call him the Sleeper."',
    '"Putting him to sleep took all their strength, and nobody has seen the guardians since. Then, a month ago, the hum of the Stones turned sour. The sound hurts the animals and makes them wild."',
    '"The signs you saw in that canyon are carved on the Stones too, so whatever attacked you is part of this. Go and talk to Captain Maren. She needs someone brave."',
  ].forEach((t, i) => { if (INTRO[i]) INTRO[i].text = t; });

  // ---------- Notes, signs and tablets. The ones not listed here keep their original words ----------
  const L = (id, text) => { if (LORE[id]) LORE[id].text = text; };
  L('pond', [
    'There are five Humming Stones: one in the forest, one in the desert, one on the coast, one in the mountains, and one in the sky.',
    'Together the five hum a single steady note. While that note holds, the Sleeper under the northern mountains stays asleep.']);
  L('ruin', [
    'A carving of five tall stones in a ring. Under them, someone lies asleep.',
    'Below the picture are the words: DO NOT WAKE HIM.']);
  L('door', [
    'A stone door as tall as a house, set into the mountain. Purple light leaks around its edges.',
    'You put your ear to it, but you hear nothing. Is the Sleeper still in there?']);

  // ---------- Places. Tamsin reads these aloud too ("What I saw: ..."), so each is a plain description ----------
  const place = {
    thorn: 'A ring of boulders, closed off by a thorn wall',
    cairn: 'A yard with two stone blocks and two empty slots to push them into',
    arena2: 'A stone ring with a challenge horn. This fight is a hard one',
    cave4: 'A mound of sand with a cave buried under it',
    gull: 'A shipwreck on the beach. Its drowned crew still walks around it',
    cstone: 'A Humming Stone on the lighthouse rock. You can only walk there at low tide',
    skspire: 'Stormcallers stand on rocks you cannot reach. Shoot them with your bow',
    ironjaw: 'A lump of black iron on a rock in deep water. A giant snapper sleeps on it',
    salt: 'A fishing village. All of its ships were lost at sea',
    skgarden: 'Crystal sentries guard this island. They block every hit from the front',
  };
  LANDMARKS.forEach((l) => { if (place[l.id]) l.sub = place[l.id]; });

  // ---------- Things you carry ----------
  const tool = {
    dawn: 'The guardians made this blade. It opens the black gate to the Hollow, and it hits harder than your old sword.',
    hatchet: 'Cuts through thick roots that a sword cannot cut. In a fight, cut the roots that feed a rooted enemy.',
    helm: 'An old bronze helmet that holds air. It lets you swim through flooded passages.',
    glider: 'A cloak that catches the wind. Use it at the edge of a broken bridge to glide across.',
  };
  Object.keys(tool).forEach((k) => { if (TOOLS[k]) TOOLS[k].desc = tool[k]; if (DUN_TOOLS[k]) DUN_TOOLS[k].desc = tool[k]; });

  // ---------- Journal notes on the big creatures. The ones not listed here keep their original words ----------
  const beast = {
    crabking: 'The huge crab of Crab Hollow. Its front is armored, so hit it from behind. It throws a ring of stones when it rears up.',
    mimicking: 'It looks like a chest the size of a cart, but it is a monster. It leaps a long way.',
    briar: 'A giant boar with a notch in its left ear. The sour sound hurt it more than any other animal. It charges, then throws a ring of thorns.',
    captain: 'The captain of Saltmere\'s lost ships. He leaps, throws a ring of harpoons and calls his crew.',
    admiral: 'He led the lost ships of Saltmere. He leaps, throws a ring of harpoons and calls his crew.',
    ironjaw: 'A giant snapper that lives on an island of iron. Its bite ring is wide. Step out, then strike while it is up.',
    treant: 'A giant living tree. Its roots come up where you stand, and it throws rings of thorns.',
    centi: 'Its armor blocks every blade. Light a bomb pod and lead it over the blast, then strike while the armor is off.',
    abyss: 'Its wet hide turns most of a sword blow. Open one of the three drains. The pool drops and the head is stranded beside that drain. Hit it then.',
    yeti: 'It swings its club three times in a row. Roll out of each ring, then strike while it catches its breath.',
  };
  Object.keys(beast).forEach((k) => { if (CREATURES[k]) CREATURES[k].note = beast[k]; });

  // =================================================================================================================
  // 2. The people. Lines are keyed by the stage they start at.
  // =================================================================================================================

  const HERBS = 'Cut the tall grass and you will find healing herbs. Odo turns two of them into a tonic.';
  const WHISTLE = 'Carry a reed whistle in the marsh. Snappers hate the sound, and it makes them pop up.';
  // ---------- Villagers of Base Camp ----------
  const VL = {
    v1: { // Hale: wants his boars home; Tamsin's father
      0: ['My boars used to eat out of my hand. Now their eyes glow and they charge anything that moves.',
        HERBS,
        'My biggest boar, Burr, ran away to the north. He has a notch in his left ear. Be careful if you meet him.',
        'If you have spare herbs or resin, Mira at the trading post pays coins for them.'],
      1: ['Three of my boars came home last night. They were calm again.',
        'Tamsin is my daughter. She is ashamed that she ran away in the canyon. I told her that she came back, and that is what matters.',
        HERBS],
      3: ['Seven of my boars are home now. One of them let me touch her nose.',
        'I am building a bigger pen. I think the rest will come home soon.'],
      5: ['My boars are walking north again. I could not stop them.',
        'Do not blame yourself. You brought them home once, and you can do it again.'],
      7: ['All of my boars are home, and they are calm. Thank you.',
        'We have new piglets! One of them looks just like Burr, my old boar.',
        'Tamsin is teaching me to read her maps. I am slow, but she is patient.'],
    },
    v2: { // Ina: wants Pip to be able to play outside safely
      0: ['Bread is in the oven. Fix that Stone and I will bake you a whole pie.',
        'My child Pip wants to go exploring. I say no. It is too dangerous out there right now.',
        'At night you can see little sparkles in the ground out there. Those are buried supplies. A lantern shows you where to dig.',
        'Rest at the fire before a long walk. You wake up healed, and your progress is saved.'],
      1: ['You fixed the Stone! I am baking your pie right now.',
        'Pip keeps asking when you will be back.',
        'Rest at the fire before a long walk. You wake up healed, and your progress is saved.'],
      3: ['I let Pip play near the gate now. It feels safer out there.',
        'I always bake one extra loaf. It is for you.'],
      5: ['The animals are wild again. I am keeping Pip inside the camp.',
        'We are all scared. But you have helped us before, and we believe in you.'],
      7: ['Pip played outside the gate all day, and I did not worry once.',
        'I am baking bread for the whole camp tonight. Come and have some.'],
    },
    v3: { // Pip: wants to go outside the gate
      0: ['I saw a turtle THIS big in the marsh!',
        'Tamsin says if you dodge when a boar charges, it runs into a tree. Bonk!',
        'Is it true there is a giant asleep under the mountains? Bram says yes. Mum says do not ask Bram things.',
        'There is a stone ring a long way north-east of here, off the marsh road, with a horn in it. Tamsin says blowing it starts a fight. I am not allowed.'],
      1: ['The Stone sounds nice now. I can hear it from here!',
        'What was it like up there? Did you see any monsters?',
        'Have you been to the stone ring with the horn? It is north-east of here, off the marsh road.'],
      3: ['Mum lets me go as far as the gate now!',
        'Jory says a boy called Finn lives in Saltmere, by the sea. I am going to write him a letter.'],
      5: ['Mum says she is not scared, but I can tell that she is.',
        'You beat the giant boar. You can beat the bad man too.'],
      7: ['Finn wrote back to me! He wants to show me his lighthouse.',
        'Mum let me go outside the gate. It is mostly grass. I loved it!',
        'Bram let me colour in the sea on his map. I made it orange.'],
    },
    v4: { // Jory: lost his father at sea; keeps his cap
      0: ['The bell in the marsh used to ring sweet. Now it sounds like a cracked pot.',
        'Something huge lives under that bell. It took my whole net in one bite. We call it Old Snapjaw.',
        WHISTLE,
        'I grew up by the sea. Now I only fish in ponds. Ponds are safer.'],
      1: ['The bell in the marsh rang this morning. It sounded sweet again.',
        WHISTLE,
        'This cap was my father\'s. He was a sailor. His ship, the Gull, never came home.'],
      3: ['I might go back to Saltmere and see the sea again. I have not been there since I was a boy.',
        'Mira wants me to take a letter to her sister Nella in Saltmere.'],
      5: ['The bell in the marsh has stopped ringing. That worries me.',
        'Be careful out there. We want you to come back.'],
      7: ['I went to see the sea again. It was beautiful.',
        'I visited my father\'s ship, the Gull, and I left his cap there. It felt right.',
        'Odessa is building a new ship in Saltmere. I am helping her with the ropes.'],
    },
  };
  Object.keys(VL).forEach((k) => { if (VILLAGERS[k]) VILLAGERS[k].lines = VL[k][0]; });

  // ---------- People elsewhere who talk one line at a time ----------
  const AMB = {
    odessa: ['Odessa the Shipwright', {
      0: ['Welcome to Saltmere. We had forty ships once. Sixty years ago they all sailed into a terrible storm, and none of them came back.',
        'The drowned sailors still walk the beach at low tide. When you beat one, smash its bones, or it will get up again.',
        'The Coast Stone is sealed with three keystones. One is in the wreck of the Gull, to the south. One is in the Sunken City, behind deep water. One is buried under an X on the south beach.',
        'The Drowned Captain is in the Coral Crypt, north of here. If you ever beat him, come and tell me.',
        'Watch the tide. When the water comes in, get off the beach, or it will throw you back.',
        'My job is building ships. But everyone here is afraid of the sea now, so I have never built one.'],
      3: ['The drowned sailors are gone. They can rest at last. Thank you.',
        'I have started to build a new ship. It is the first one here in sixty years.'],
      5: ['The Coast Stone is silent again. I am afraid the drowned sailors will come back.',
        'Please hurry. Finn is trying to be brave, but he is scared.'],
      7: ['My new ship is almost finished. We will sail her in spring.',
        'Jory from your camp is helping me. He is very good with ropes.'],
    }],
    finn: ['Finn', {
      0: ['The lighthouse still turns and nobody is in it! I checked. Well. I looked from far away.',
        'You can only walk to the lighthouse when the tide is out. I counted. The water stays out longer than it stays in.',
        'Something big is wrapped around the lighthouse rock. At night you can hear it breathe.',
        'Nella sells arrows. She says they are for fish. Nobody shoots fish.',
        'I want to look after the lighthouse when I grow up.'],
      3: ['The lighthouse lamp stopped flickering! I stayed up all night to watch it. I am very tired.',
        'I walked all the way to the lighthouse and back. I checked the tide twice first.'],
      5: ['The Coast Stone went quiet. Odessa is worried. Can you fix it again?',
        'I am not scared. Well. I am a little bit scared.'],
      7: ['The Coast Stone is humming again! You did it!',
        'Odessa says I can look after the lighthouse when I am ten. I am eight. That is only two more years!',
        'Pip from Base Camp wrote me a letter. Do you know Pip?'],
    }],
    cirrus: ['Old Cirrus', {
      0: ['A visitor! I have not seen anyone up here for years. Rest at my fire. It is the only one up here.',
        'Mind the wind on the cloud bridges. Wait for it to drop, then cross. It blows your arrows off course too.',
        'Crystal sentries block every hit from the front, so get behind them. Stormcallers stand on rocks you cannot reach, so shoot them with your bow.',
        'If you see a dark shadow on the ground, move. The great owl is diving at you, and it makes no sound at all.',
        'A great whale used to live in these clouds. It sang to the Sky Stone. I still look for it every day.'],
      5: ['Rest here if you need to. The fire is still warm.',
        'Get the Stones back. Maybe then the whale will come home.'],
      7: ['Listen! The great whale came back this morning. That is its song.',
        'I waited years to hear that song again. Thank you.'],
    }],
  };
  const REEDS = 'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.';
  const REEDHAVEN = {
    0: ['Welcome to Reedhaven. Few come this deep. Rest at our fire; you can travel between fires you have rested at.',
      'Mind the Bog Toads. Watch for the ring on the ground and step out of it before they land.',
      'There is a cave south-east of here called the Slime Den. When you cut a slime in there, it splits into two.',
      REEDS,
      'Many people here are sick with a fever. I am the only healer, so I cannot leave.'],
    3: ['Fewer people are sick now. Last night I slept until morning.',
      REEDS,
      'If you see my father, Fenwick, please tell him that I am well. He worries about me.'],
    5: ['More people are getting sick again. It started when the Stones went silent.', REEDS],
    7: ['Nobody here is sick any more. I can finally rest.',
      'I went home to see my father on Sunday. He cooked far too much food.',
      REEDS],
  };
  const DIG = 'Dig wherever you see a sandy X. And there is a big hollow mound out in the Far Dunes, east through the gap in the cliffs. I never dared open it.';
  const MARL = {
    0: [DIG,
      'Scorpions were crossing the bridge at night, so my sister Maren had it cut down. Tell her I am not angry. She was right.'],
    3: [DIG, 'I am going home to camp soon. First I want to find something good to bring to my sister.'],
    5: ['The desert is too quiet today. I do not like it.', 'If you see my sister Maren, tell her I am coming home when this is over.'],
    7: ['I went back to camp to see my sister. She shouted at me, and then she hugged me.', DIG],
  };

  // ---------- Scenes: each happens once, the first time you talk to someone after the moment has come ----------
  // Listed latest first. `then` runs after the last line.
  const shop = () => openShop(), work = () => openWorkshop();
  const SCENES = {
    maren: ['Captain Maren', [
      ['won', () => F().won, ['You did it! Now sit down before you fall down.', 'The Stones are humming and the animals are calm. Everyone here is safe because of you.', 'You will always have a home in this camp.']],
      ['dawn', () => S.tools.dawn, ['So that is the blade the guardians made. It is very bright.', 'The black gate is behind the altar in the Vault. Go through it when you are ready.', 'And come back alive. That is an order.']],
      ['theft', () => F().revealed, ['He took all five Stones? Then we will take them back.', 'This is not your fault. You did everything we asked you to do.', 'Hollow Pass is open again, south-east of camp. The Vault is behind the shrine at the far end. Go there next.']],
      ['marl', () => F().reported && F().metMarl, ['You found my brother? Is he all right?', 'I have worried about him every day since we lost the bridge.', 'Thank you for telling me.']],
      ['bridge', () => F().reported && F().bridgeFixed && !F().metMarl, ['The bridge is back up. Good work.', 'I was the one who had it cut down. Scorpions were crossing it at night. But my brother Marl was still on the other side.', 'He digs for treasure at the Palm Oasis, in the desert. If you see him, please come back and tell me he is all right.']],
    ]],
    bram: ['Bram the Mapmaker', [
      ['won', () => F().won, ['You did it. All five Stones are humming again.', 'I went to the forest Stone this morning and rang its pillars, like my grandmother used to. I will do it every spring from now on.', 'I am drawing a new map of the frontier. Your name is going on it.']],
      ['theft', () => F().revealed, ['So the Sleeper is a man, and his name is Vane. None of the old stories told us that.', 'I thought the Stones went sour because I stopped looking after them. But it was Vane all along.', 'Please be careful. He has the power of all five Stones now.']],
    ]],
    tamsin: ['Tamsin the Scout', [
      ['won', () => F().won, ['I walked to the end of Hollow Pass yesterday, all by myself.', 'This time I was not scared.']],
      ['theft', () => F().revealed, ['I want to come with you, but Maren needs me to guard the camp.', 'Go and get those Stones back. I will keep everyone here safe.']],
    ]],
    odo: ['Odo the Tinker', [
      ['won', () => F().won, ['The bridge I built is still standing. I go and look at it every morning.', 'And now I have a new story to tell by the fire. It is about you.'], work],
      ['theft', () => F().revealed, ['So the Sleeper is real. I thought it was only a story.', 'Let me look at your gear. I want it to be as strong as I can make it.'], work],
      ['bog', () => S.up.bog, ['Is that a bog iron blade? Only one smith makes those. His name is Garrick, and he taught me my trade.', 'A giant snapper sank his boat while I was in it. I was so ashamed that I never went back.', 'I think it is time I wrote him a letter.'], work],
      ['bridge', () => F().reported && !F().bridgeFixed && F().metOdo, ['Maren wants the Canyon Bridge back. I built the first one, and I can build a better one.', 'Bring me 6 pine resin, 6 marsh reeds and 25 coins.'], work],
    ]],
    mira: ['Mira the Trader', [
      ['won', () => F().won, ['My sister Nella wrote me a letter! She is coming to visit.', 'I have not been this happy in years. Now, what can I get you?'], shop],
      ['theft', () => F().revealed, ['I heard what happened to the Stones. I am glad you are alive.', 'Buy what you need before you go. I want you to come back safe.'], shop],
      ['salt', () => S.found.salt && F().metMira, ['You have been to Saltmere? My sister Nella has a shop there.', 'We had an argument six years ago, and we have not spoken since. I miss her.', 'Anyway. Here is what I have for sale.'], shop],
    ]],
    nella: ['Nella the Trader', [
      ['won', () => F().won, ['Odessa is building a ship, so I am selling a lot of rope. Business is good!', 'And I wrote to my sister Mira. I am going to visit her.'], shop],
      ['met', () => 1, ['Welcome. I sell tonics, resin and arrows.', 'Are you from Base Camp? My sister Mira is the trader there. If she asks, tell her I am doing well.'], shop],
    ]],
    v1: ['Hale the Farmer', [
      ['burr', () => F().lab0 || F().bossDead, ['I heard there was a giant boar at the Humming Stone. Did it have a notch in its left ear?', 'Then that was Burr. I raised him from a baby.', 'Please do not be sorry. He was in pain, and now it is over. Thank you for telling me.']],
    ]],
    v2: ['Ina the Baker', [
      ['won', () => F().won, ['You saved us all! Pip is telling everyone that you are a hero.', 'There is fresh bread by the fire. Take as much as you like.']],
      ['theft', () => F().stolen, ['I heard that the Stones were stolen. Pip is frightened, and so am I.', 'Please get them back. And please be careful.']],
      ['gate', () => F().mountDone, ['Four Stones are fixed! I can hardly believe it.', 'Pip asked to go outside the gate today. For the first time, I said yes.']],
    ]],
    v4: ['Jory the Fisher', [
      ['gull', () => F().coastDone, ['I heard that the drowned sailors on the coast are at rest now. The crew of the Gull too?', 'My father was on the Gull. I was five years old when it sank. This is his cap.', 'Thank you. I have waited a long time to hear that.']],
    ]],
    odessa: ['Odessa the Shipwright', [
      ['theft', () => F().revealed, ['So the Sleeper took the Stones, and his name is Vane.', 'Our drowned sailors were resting at last. Please get the Stones back, so they can stay that way.']],
    ]],
    cirrus: ['Old Cirrus', [
      ['theft', () => F().stolen, ['You are alive! I saw you fall from the sky.', 'A man in a dark coat walked past my fire. He was carrying all five Stones. I was afraid, so I hid.', 'Please stop him.']],
    ]],
    wren: ['Wren the Herbalist', [
      ['whistle', () => S.tools.whistle && S.tools.flippers, ['Is that a reed whistle? My father, Fenwick, makes those.', 'He did not want me to move out here, and we argued about it. If you see him, please tell him that I am well.']],
    ]],
    garrick: ['Garrick the Bogsmith', [
      ['won', () => F().won && S.up.bog, ['I got a letter from Odo, the tinker at your camp. He was my apprentice, twenty-six years ago.', 'He says he is sorry about my boat. I never cared about the boat. I am just glad he is alive.']],
    ]],
    fenwick: ['Fenwick', [
      ['won', () => F().won && S.tools.whistle, ['My daughter Wren came home on Sunday! She stayed for supper.', 'I said I was sorry, and so did she. It was the best day I have had in years.']],
    ]],
  };
  /** The scene someone is waiting to play, if any. Playing one also retires the older ones it has overtaken. */
  const scene = (who) => {
    const q = SCENES[who]; if (!q) return null;
    const f = F(), due = q[1].filter((s) => !f['st_' + who + '_' + s[0]] && s[1]());
    if (!due.length) return null;
    return { name: q[0], pages: typeof due[0][2] === 'function' ? due[0][2]() : due[0][2], play: () => { q[1].slice(q[1].indexOf(due[0])).forEach((s) => { if (s[1]()) f['st_' + who + '_' + s[0]] = 1; }); saveState(); }, then: due[0][3] };
  };
  STORY.scenes = SCENES; STORY.villagers = VL; STORY.ambient = AMB;

  const talk0 = talk;
  talk = function (who) {
    const f = F();
    const first = (who === 'maren' && f.bossDead && !f.reported) || (who === 'odessa' && f.dead_captain && !f.odessaPaid) || (who === 'fenwick' && !S.tools.whistle); // business before talk
    const sc = first ? null : scene(who);
    if (sc) { sc.play(); return say(sc.name, sc.pages, sc.then); }
    if (AMB[who] && !first) return say(AMB[who][0], [turn(who, AMB[who][1])]);
    if (VL[who]) VILLAGERS[who].lines = now(VL[who]);
    return talk0(who);
  };

  // ---------- What Maren tells you to do next ----------
  marenHint = function () {
    const f = F();
    return !S.tools.lantern ? 'Take the north trail into the forest. The Old Watchtower is at the end of it, and the lantern is in a chest there.'
      : !f.stoneSolved ? (sealLeft('forest') ? 'The Humming Stone is east of the Watchtower, but it is sealed. You need ' + sealLeft('forest') + ' more keystone' + (sealLeft('forest') === 1 ? '' : 's') + '. ' + SEALS.forest.where + '.'
        : 'The Humming Stone is east of the Watchtower. Turn your lantern on near its four pillars to see the numbers, then ring them one to four.')
      : !f.bossDead ? (f.lab0 ? 'So the trouble is under the Stone. Take the stairs next to it and go down. Bring tonics, and come back for more if you run out.'
        : 'There is a giant boar next to the Humming Stone. Beat it first. Then we can fix the Stone.')
      : !f.reported ? 'You have something to show me, I think.'
      : !f.overlook ? 'The North Gate is open. Go through it, north of the Humming Stone, and tell me what you see from the overlook.'
      : !f.bridgeFixed ? 'One Stone fixed, four to go. The Desert Stone is next. Odo can rebuild the Canyon Bridge if you bring him 6 pine resin, 6 marsh reeds and 25 coins.'
      : !f.desertDone ? 'The bridge is up. The Desert Stone is south-west, past the red rocks. Rest at the oasis fire on the way.'
      : !S.tools.flippers ? 'Two Stones fixed. The third is on the Drowned Coast, far to the east, across deep water. Go through the marsh to Reedhaven, in the Deep Swamp, and ask Wren how to cross. The mountain road is still blocked by snow.'
      : !f.coastDone ? 'You have your flippers. Swim the channel east of Reedhaven to the Drowned Coast and find its Stone at the lighthouse. The mountains can wait until the snow clears.'
      : !f.mountDone ? 'Three Stones fixed, and the snow on the mountain road has melted. Go through the North Gate and follow the ridge east to the Mountain Stone.'
      : !f.skyDone ? "Four Stones fixed. The Sleeper's Door has opened, in the far north-east of the mountains. Behind it, a stair climbs into the clouds. The last Stone must be up there."
      : !S.tools.dawn ? 'Go to Hollow Pass, south-east of camp. It is open again. The Vault is behind the shrine at the far end. Find the five pieces of the blade in there.'
      : !f.won ? 'Go through the black gate behind the altar in the Vault. Free the five Stones first. Then you can fight Vane.'
      : 'All five Stones are humming again, and the Sleeper is gone for good. You did that. There are still bounties on the board, and places you have not found yet.';
  };

  // ---------- Questions you can ask ----------
  TOPICS.maren = () => {
    const f = F(), s = stage(), t = [{ q: 'What should I do now?', a: [marenHint()] }];
    if (s < 5) t.push({ q: 'Why are the animals wild?', a: [
      'About a month ago the animals changed. Boars that used to run from people started charging them. Their eyes glow purple, and when they are not fighting they all wander north.',
      'They are not evil. They are hearing something that hurts them, and it is making them wild.'] });
    if (s < 5) t.push({ q: 'What is the Humming Stone?', a: [
      'A tall standing stone in the forest north of here. It has hummed one steady note for as long as anyone remembers.',
      'A month ago the note went sour. That was the same week the animals changed. Old Bram, our mapmaker, knows the history. Ask him.'] });
    if (f.metMarl && s < 7) t.push({ q: 'About Marl', a: ['Marl is my younger brother. He has never once done what I told him to do.', 'Cutting that bridge kept the camp safe. But leaving him on the other side was the hardest thing I have ever done.'] });
    if (s === 7) t.push({ q: 'What happens now?', a: ['We mend the fences and fix the roofs. It is good to have normal work again.', 'You should rest. You have earned it.'] });
    t.push({ q: 'What are bounties?', a: [
      'Jobs I pin to the board behind me. Three new ones every morning: thin out the wild animals, gather supplies, or track down that day\'s Elder.',
      'Finish one, collect your coins at the board, and spend them with Odo.'] });
    return t;
  };
  TOPICS.bram = () => {
    const f = F(), s = stage();
    const t = [
      { q: 'Who made the Stones?', a: [
        'Five guardian spirits made them. People called the Stonekeepers looked after them. My grandmother was one of the last.',
        'There is one Stone in each land: forest, desert, coast, mountain and sky. You can read about them on the old tablet at the Still Pond, south-east of camp.'] },
      { q: 'What are the Stones for?', a: [
        'Together the five hum one steady note, like a lullaby. It keeps the Sleeper asleep under the northern mountains.',
        'If even one Stone turns sour, the lullaby stops working. The sound hurts the animals and makes them wild.'] },
    ];
    if (s < 5) t.push({ q: 'What is the Sleeper?', a: [
      'A thief from the old stories. He tried to take the power of the Stones, so the guardians put him to sleep.',
      'Nobody alive has seen him. Some songs say he is a giant, as big as a hill.'] });
    if (s >= 5 && s < 7) t.push({ q: 'Who is Vane?', a: [
      'He is the Sleeper from the old stories. He wanted the power of the Stones, and now he has it.',
      'The guardians stopped him once. This time it is up to you.'] });
    if (s < 5) t.push({ q: 'Whose map was it?', a: [
      'It was my grandfather\'s. It showed a treasure at the end of Hollow Pass.',
      'There was no treasure, and you got hurt because of it. I am sorry.'] });
    if (f.bossDead && s < 5) t.push({ q: 'Is something wrong?', a: [
      'My family used to ring the pillars around the forest Stone every spring, to look after it. I stopped doing it four years ago.',
      'Now I am afraid that all of this is my fault.'] });
    if (f.bossDead && s < 5) t.push({ q: 'Which Stone is next?', a: [
      ['The desert first, once the bridge is rebuilt. Then the coast, then the mountains when the snow clears.', 'The coast. There is deep water in the way, so ask for help at Reedhaven, in the Deep Swamp. The mountains come after that.', 'The mountains. Go through the North Gate, then east along the ridge.', 'The sky! The way up is behind the Sleeper\'s Door, in the far north-east of the mountains.'][s - 1]] });
    return t;
  };
  TOPICS.tamsin = () => {
    const f = F(), blocked = [];
    if (!S.tools.hook) blocked.push('Thorn walls. Too thick for a normal blade. The captain has a cutter she lends to people who have earned it.');
    else blocked.push('Thorn walls, but you have the cutter now. Swing at them. They are marked on your map.');
    if (!f.bossDead) blocked.push('The North Gate is sealed until the Humming Stone is fixed. And the Canyon Bridge south is broken, so nobody reaches the desert yet.');
    else if (!f.bridgeFixed) blocked.push('The Canyon Bridge south is broken, so nobody reaches the desert yet. Talk to Odo about that.');
    else if (!f.coastDone) blocked.push('The mountain road is blocked by snow. You cannot get up there until it melts.');
    return [
      { q: 'Where should I explore?', a: [scoutHint()] },
      { q: 'Any tips for fighting?', a: [
        'Every animal warns you before it attacks. Boars shake. Moths puff up. Snappers blow bubbles.',
        'See the warning, dodge, then hit back while it recovers. Do not stand there trading blows.',
        'Low on hearts? Drink a tonic or come back to the fire. Animals you beat return when you rest.'] },
      { q: 'What is blocking the paths?', a: blocked },
      { q: 'What are Elders?', a: [
        'The oldest animal of each kind. They have heard the sour note the longest, so they are bigger and meaner.',
        'One turns up somewhere new each day, and I mark it on the bounty board. Beat it and it drops a crystal shard. Odo needs those for his best work.'] },
      { q: 'You came back for me', a: [
        'We ran a long way. Then Bram stopped and said we could not leave you there. He was right.',
        'So we went back and carried you home.'] },
    ];
  };
  TOPICS.fenwick = () => {
    const f = F();
    return [
      { q: 'Why is the marsh dangerous?', a: f.bossDead ? [
        'It is safer than it was, but some snappers still come up to the boardwalks.',
        f.snapjawDead ? 'And you beat Old Snapjaw! I can sleep at night again.' : 'Be careful at the old bell south-east of here. Something very large lives under it.'] : [
        'The snappers used to stay in the deep water. Since the hum went sour they come right up to the boardwalks.',
        'Go and listen to the old bell south-east of here. It is tuned to the Stone. While it rings flat, the marsh is not safe.'] },
      { q: 'Tell me about Moss Turtles', a: [
        'Gentle as cows and heavy as boulders. The sour note does not seem to bother them. Too slow to care, maybe.',
        'Hit one and it only hides in its shell. Blow a reed whistle and it walks over and sits down right where you stood.'] },
      { q: 'Do you live alone?', a: stage() === 7 ? ['Yes, but my daughter Wren visits me every month now.'] : [
        'Yes. My daughter Wren lives in Reedhaven, in the Deep Swamp east of here. People were sick there, and she went to help them.',
        S.found.reed ? 'You have been there? Is she well? Is she eating enough?' : 'If you ever go there, please tell her that I miss her.'] },
    ];
  };

  // =================================================================================================================
  // 3. Lines spoken from inside functions. Key: the first page of the original.  Value: the new pages, or a function.
  // =================================================================================================================
  const SPADE = 'I dig at the Scorpion Pit, south-east of here, but scorpions have taken it over. Beat them all and open the chest, and I will give you my spare shovel.';
  const SAY = {
    // ----- The prologue -----
    'Slimes first, runes after. Clear the canyon behind us.': ['There are still slimes behind us. Beat them all first, then we can look at the stones.'],
    'Five standing stones in a half circle. Each is cut with a different sign: a leaf, a sun, a wave, a snowflake and a wing.': [
      'Five standing stones in a half circle. Each one has a different sign: a leaf, a sun, a wave, a snowflake and a wing.', 'There is no treasure here. But the stone feels warm when you touch it.'],
    'Easy. Do not get up too fast. You have been out for two days.': [
      'Easy. Do not get up too fast. You have been out for two days.', 'Something attacked you in Hollow Pass. Bram, Tamsin and Mira ran away, but then they went back for you and carried you here.',
      'I am Maren. This is Base Camp, the last village on the frontier. Sit by the fire. Odo has a story you should hear before anything else.'],

    // ----- Maren -----
    'You fixed it. I can hear it from here: one clean note.': [
      'You fixed it! I can hear it from here: one clean note.', 'And the North Gate opened by itself? Then Bram is right. The hum of the Stone controls that gate.',
      'There are four more Stones, and the animals are still heading north, so this is not over. Take my thorn cutter. It will get you through the thorn walls you have walked past.'],
    'Good, you made it. I am Maren, captain of this camp. Rest at the fire whenever you like: it heals you and saves your progress.': [
      'You are back on your feet. Good. Rest at the fire whenever you like: it heals you and saves your progress.', 'Here is the trouble. The animals around here have turned wild. Their eyes glow purple and they attack on sight.',
      'It started when the Humming Stone in the forest began to sound wrong. I need someone brave to go and fix it, and you did not run away in that canyon.',
      'First take the north trail to the Old Watchtower. There is a lantern in a chest there, and you will need it. Ask me anything before you go.'],

    // ----- Mira, Bram, Tamsin -----
    'Welcome to the trading post. I buy herbs, resin and reeds, and I sell tonics and supplies.': [
      'You are awake! I am sorry I ran away in the canyon. I was so scared.', 'This is my trading post. I buy herbs, resin and reeds, and I sell tonics and supplies.', 'I also get one crystal shard a day, and now and then something special. Have a look.'],
    'I am Bram. I draw the maps. My family looked after the Humming Stone for six generations, before people forgot what it was for.': [
      'I am Bram. I draw the maps. I am sorry I ran away in the canyon. I am glad you are alive.', 'My family used to look after the Humming Stone in the forest. If you want to know about the Stones, ask me.'],
    'Back for more old stories?': () => [turn('bram', {
      0: ['Back for more old stories?'],
      1: ['I can hear the forest Stone from here. It sounds beautiful. What do you want to know?', 'You fixed a Humming Stone! My family could not have done that. What do you want to know?'],
      3: ['You are fixing them one by one. I never thought I would see this. What do you want to know?'],
      5: ['Vane has all five Stones now. Be careful. What do you want to know?'],
      7: ['I am drawing a new map of the frontier. You helped me fill in most of it.', 'Pip coloured in the sea on my map. It is orange. I like it.'],
    })],
    'Tamsin, camp scout. I know what is out there and what bites.': [
      'Tamsin, camp scout. I know what is out there and what bites.', 'I ran away in the canyon, and I am sorry. I will not run again. If you need advice, ask me.'],
    'Where to next?': () => [turn('tamsin', {
      0: ['Where to next?', 'I checked the fence this morning. Nothing got in. What do you need?'],
      1: ['The animals in the forest are calmer now. Where to next?', 'I saw two boars eating grass today. They did not even look at me. Where to next?'],
      3: ['The birds are singing again. Where to next?', 'It is getting safer out there. What do you need?'],
      5: ['The animals are all walking north again. What do you need?', 'Ask me anything. Then go and stop Vane.'],
      7: ['No trouble anywhere today. Where to next?', 'I am teaching my father to read my maps. Where to next?'],
    })],

    // ----- Villagers -----
    'You beat Old Snapjaw? Then I owe you a fish. The whole marsh owes you one.': () => [stage() >= 5 ? now(VL.v4)[1] : 'You beat Old Snapjaw? Then I owe you a fish. The whole marsh owes you one.'],
    'Two Stones fixed, they say. The boars near my fence have been calmer all week. Thank you.': (who) => { const k = Object.keys(VL).find((q) => VILLAGERS[q].name === who); return [now(VL[k || 'v1'])[0]]; },

    // ----- Marl, Wren, Fenwick, Garrick -----
    'Dig wherever you see a sandy X. And there is a big hollow mound out in the Far Dunes, east through the gap in the cliffs. I never dared open it.': () => [turn('marl', MARL)],
    'You cleared the Scorpion Pit? Then you have earned this. It has dug up half this desert.': ['You cleared the Scorpion Pit? Then you have earned this shovel. It has dug up half this desert.', 'When you get back to camp, please tell my sister Maren that I am well.'],
    'Marl. I dig for a living. This desert is full of buried things, each marked with a sandy X.': () => (F().st_marlMet ? [SPADE] : (F().st_marlMet = 1, [
      'I am Marl. I dig for a living. This desert is full of buried things, each marked with a sandy X.', 'Captain Maren is my sister. When the bridge was cut down, I was stuck on this side.', SPADE])),
    'They are ready. Toad hide, sealed with slime wax and cured overnight. Nothing swims like a toad.': [
      'Your flippers are ready! Nothing swims like a toad.', 'They only work in calm water. The open sea and a rising tide are too strong for anyone, so do not try.'],
    'The hides are stretched and waxed, and now they have to cure. That takes a night and no less.': [
      'Your flippers are almost ready. They need one night to dry.', 'Rest at the fire here, or any fire, and then come back to me.'],
    'You want to cross the east channel to the coast? Nobody wades that. We swim it, in flippers made of giant toad hide.': [
      'You want to cross the water to the coast? You will have to swim. I can make you flippers out of toad hide.', 'I need four toad hides. The Bog Toads all over this swamp drop them.',
      'I also need slime wax to seal them. It comes from the Slime Mother, a huge slime in the Slime Den, east of here.', 'Bring me the hides and the wax and we will start.'],
    'Four hides, and the wax. Good ones, too.': ['Four hides, and the wax. Good ones, too.', 'Leave them with me. The flippers need one night to dry. Rest at a fire and come back.'],
    'You raised the Sunken Road! My grandmother always said a turtle could do it.': () => [turn('fenwick', {
      0: ['You raised the Sunken Road! My grandmother always said a turtle could do it.', 'Come in and sit down. It is nice to have company.'],
      3: ['The birds are back in the marsh. That is a good sign.', 'I carved eleven whistles this week. I only need one!'],
      5: ['The marsh is too quiet today. I do not like it.', 'I am worried about my daughter Wren, out there in the swamp. Please get those Stones back.'],
      7: ['Listen to all those frogs! The marsh is happy again.', 'My daughter Wren is coming to visit again at the end of the month.'],
    })],
    'That edge will hold. Bog iron never rusts. It only gets meaner.': () => [F().st_odo_bog ? 'So Odo is at your camp? He was the best apprentice I ever had. Tell him I am not angry about the boat.' : 'That edge will hold. Bog iron never rusts. It only gets meaner.'],
    'Let me see that sword. Hm. Camp steel. Soft as cheese. It will do for boars.': [
      'Let me see that sword. Hm. Camp steel. Soft as cheese. It will do for boars.', 'There is a special iron in this swamp. We call it bog iron. A blade made with it never goes dull.',
      'The biggest lump of it is on a rock in the deep water north-east of here. Old Ironjaw, a giant snapper, sleeps on it. He sank my boat once.',
      'You would need to swim out. Bring me that lump and 4 marsh reeds, and I will make your sword stronger. No charge. I want that snapper gone.'],
    'You put the Captain down? Truly down?': ['You beat the Drowned Captain? Really?', 'He was my grandfather. Now he can rest. Thank you.', 'Take this. The village saved it to pay someone brave enough to help us.'],

    // ----- The Stones -----
    'The Rootwood sags and goes still. Far above you, the Humming Stone rings one clean note, and the sour hum is gone.': [
      'The giant tree stops moving. Far above you, the Humming Stone rings one clean note. The sour hum is gone.', 'The purple glow fades from the roots. This Stone is fixed.', 'Far to the north, you hear stone grinding on stone. The North Gate is opening.'],
    'The last plate stops rattling. Above you the Desert Stone rings one clean note.': [
      'The Iron Centipede stops moving. Above you, the Desert Stone rings one clean note.', 'Two Stones are fixed. The desert is calmer already.', 'The next Stone is on the Drowned Coast, far to the east. It is past the Deep Swamp, across deep water.'],
    'The great arms slide back into the dark water. Above you the Coast Stone rings one clean note, and the lighthouse lamp steadies.': [
      'The Kraken sinks back into the dark water. Above you, the Coast Stone rings one clean note, and the lighthouse lamp shines brightly.', 'All along the beach, the drowned sailors lie down. They can rest at last.', 'A warm wind blows from the sea toward the mountains. It will melt the snow on the mountain road.'],
    'The Yeti sits down in the snow, puzzled, as if it has just woken up. Above you the Mountain Stone rings one clean note.': [
      'The Yeti sits down in the snow, puzzled, as if it has just woken up. Above you, the Mountain Stone rings one clean note.', "To the north, you hear stone grinding on stone. The Sleeper's Door is opening.", 'But the Sleeper is not inside. There is only a stair, going up into the clouds.'],
    'The Storm Hawk folds its wings and drops away through the clouds. The Sky Stone rings, and four notes answer from far below: forest, desert, coast and mountain.': [
      'The Storm Hawk flies away through the clouds. The Sky Stone rings, and the other four Stones answer from far below.', 'All five Stones are humming together. You did it. For a moment the whole sky is still.'],
    'Through the spyglass you see the northern mountains. On the highest peak a purple light pulses slowly, like something breathing.': [
      'Through the spyglass you see the northern mountains. A purple light is glowing on the highest peak.', 'Far below, lines of animals are walking toward the light. The Sleeper must be waking up.',
      'Fixing the forest Stone helped, but the other four are still sour. Snow blocks the mountain road for now. The desert, south of camp, comes next.'],

    // ----- The voice -----
    'One. I can feel it again.': ['You have fixed one Stone. I can feel it again.', 'There are four more, little one. Someone else is watching you too. Be quick.'],
    'Two. The sea is next, and deep water lies in the way.': ['You have fixed two Stones. The next one is by the sea, across deep water.', 'The people of Reedhaven, in the Deep Swamp, know how to cross it.'],
    'Three. The mountain road is open now. Go north through the gate beyond the forest.': ['You have fixed three Stones. The mountain road is open now. Go north through the gate beyond the forest.'],
    'Four. Only mine is left.': ['You have fixed four Stones. Only the Sky Stone is left.', "It is above you. Go through the Sleeper's Door and climb."],
    'I hear my sister of the forest. Go on.': ['You have freed one Stone. Four more to go.'],
    'The sun serpent stirs. Go on.': ['You have freed two Stones. The guardians are starting to wake up.'],
    'The old turtle is awake. Go on.': ['You have freed three Stones. Vane is getting weaker. Keep going.'],
    'The white one remembers her name. One more.': ['You have freed four Stones. Only one is left.'],
    'That is the one. We made it to undo ourselves, if we ever had to.': ['That is the blade. Only this blade can open the black gate behind the altar.', 'The gate leads to the Hollow, where Vane is hiding. He has put each Stone in a piece of land that he stole. Take them back.'],

    // ----- After the theft: the voice explains who it is and who he is -----
    'Breathe. I have you. I had just enough left to carry you, as I did once before.': [
      'You are safe. I caught you when you fell.',
      'You are back in Hollow Pass. This is where you first met him, and where I chose you to help me.',
      'I am the guardian of the sky, the last of the five guardians. The man who took the Stones is called Vane. He is the Sleeper.',
      'Long ago he was an explorer, like you. Then he learned what the Stones can do, and he wanted all of their power for himself.',
      'We could not destroy him, so we sang him to sleep behind the great door. It took all our strength. The other four guardians went silent.',
      'A month ago he woke up. He could not take the Stones while they were sealed and sour. So he waited for you to fix them. I should have warned you. I am sorry.',
      'You can still stop him. Behind this shrine is our Vault, and inside it is a blade that can open his gate. It is in five pieces, one in each hall.',
      'You already have every tool you need. Find the blade. Go through his gate. Bring the Stones home.'],

    // ----- Vault -----
    'The fifth fragment drops into place. The five pieces run together like water and stand up out of the stone as a blade the colour of sunrise.': [
      'The fifth piece drops into place. All five pieces join together and become one shining blade, the colour of sunrise.'],
  };

  // Single pages: signs, locks, doors, and anything the table above does not replace as a whole
  const LINE = {
    'West: the Stone Yard. South: the Canyon Bridge (closed).': () => 'West: the Stone Yard. South: the Canyon Bridge' + (F().bridgeFixed ? ' and the desert.' : ' (closed).'),
    'Right now it rings flat and sour. The reeds all lean toward the north.': () => (F().stolen && !F().won ? 'Right now it is not ringing at all.' : F().bossDead ? 'Right now it rings sweet. The forest Stone must be fixed.' : 'Right now it rings flat and sour. The reeds all lean toward the north.'),
    'You put your ear to it, but you hear nothing. Is the Sleeper still in there?': () => (F().mountDone ? 'The door is open now. Behind it, a stair goes up into the clouds.' : 'You put your ear to it, but you hear nothing. Is the Sleeper still in there?'),
    'THE MOON ROAD. It only holds a traveller at night. Be off it before dawn.': 'THE MOON ROAD. You can only walk on it at night. Get off it before the sun comes up.',
    'Fresh rockfall blocks Hollow Pass. Your friends must have carried you out just before it came down.': 'Fallen rocks block Hollow Pass. You cannot get back in for now.',
    "The Sleeper's Door is shut. Whatever the White Alpha guards, it guards this too.": "The Sleeper's Door is shut. It will not open until the Mountain Stone is fixed.",
    'A gate of black glass. It does not open to hands.': 'A gate of black glass. You cannot open it with your hands. You need the blade from the altar.',
    // the walls of the five dungeons
    'Some rooms keep their prize under the floor. Lantern light shows the mark.': 'Some rooms have treasure buried under the floor. Turn on your lantern to see where to dig.',
    'There is no chest in this room. What you want is under the floor, and only lantern light shows the mark.': 'There is no chest in this room. The treasure is buried under the floor. Turn on your lantern to see where to dig.',
    'Three marks are cut by every valve: floor, middle and top. Each doorway in here is cut for one of them.': 'Each valve changes the height of the water: floor, middle or top. Each doorway only opens at one of those heights.',
    'Cold: the ice bridges hold and the ice walls stand. Hot: both are gone.': 'When it is cold, there are ice bridges and ice walls. When it is hot, they all melt.',
    'This doorway is on a different level from the sand. Somewhere a sluice controls it.': 'The sand is at the wrong height to get through here. Find the sluice wheel and turn it to move the sand.',
    'The water here is at the wrong height for this doorway. Valves set the level.': 'The water is at the wrong height to get through here. Find a valve and turn it to move the water.',
    'Ice. Either a wall of it is in the way, or a bridge of it has melted. The furnaces decide which.': 'The way is blocked. Ice walls stand when it is cold, and ice bridges melt when it is hot. Use a furnace to change it.',
    'There is no bridge here, only open sky. A bell somewhere calls the clouds.': 'There is no bridge here, only open sky. Find the sky bell and ring it to move the cloud bridges.',
    'Living roots have grown across this doorway. Something in this dungeon moves them.': 'Living roots block the way. Find the root heart in this dungeon and hit it to move them.',
    'A wall of cracked stone. It would not take much to bring it down.': 'A wall of cracked stone. Something that explodes would break it.',
    // the Vault and the Hollow
    'THE DARK HALL. What you seek is written on the floor, and only light will show it.': 'THE DARK HALL. A piece of the blade is buried in here. Turn on your lantern to see where to dig.',
    'THE BURIED HALL. Five marks. Four are empty graves, and the dead in them do not like company. The true one lies in the middle of the others.': 'THE BURIED HALL. There are five places to dig. Dig in the middle one. Monsters are waiting under the other four.',
    'The lid will not move. Three glowing targets hang on the far wall, across a gap no one could jump.': 'The lid will not move. Three glowing targets hang on the far wall. Shoot them with your bow.',
    'Frozen shut. Two glowing targets float out over the dark, far beyond a sword.': 'The chest is frozen shut. Two glowing targets float nearby. Shoot them with your bow.',
    'Five passages lead off this room. Over each is a sign: a lantern, a spade, a bow, a wave and a sword.': 'Five halls lead off this room, and each one hides a piece of the blade. Their signs are a lantern, a spade, a bow, a wave and a sword.',
    'Five hollows, all filled. The blade is yours. The black gate behind the altar will open to it.': 'You have the blade now. It will open the black gate behind the altar.',
    'Free the Stones. Each one sits in a stolen piece of its own land.': 'Every Stone he took is in a different piece of stolen land here in the Hollow. Go and find them.',
    'The Stone is dark and silent. Its heart is gone.': 'The Stone is dark and silent. Vane has stolen its power.',
    // the ground opening beside each Stone
    'The seal breaks, but the Stone does not clear. Its sour note is not coming from the Stone at all. It is coming from underneath.': 'The seal breaks, but the hum is still sour. The bad sound is not coming from the Stone. It is coming from somewhere below.',
    'The beast is down, but the Stone does not clear. Its sour note is not coming from the Stone at all. It is coming from underneath.': 'You beat the beast, but the hum is still sour. The bad sound is not coming from the Stone. It is coming from somewhere below.',
    'The ground beside it splits along a seam of old roots, and a stair goes down into the dark.': 'The ground next to the Stone cracks open. A stair goes down into the dark.',
    'The sand beside it pours away into a square shaft lined with cut stone.': 'The sand next to the Stone pours away. A stone shaft goes down into the dark.',
    'The rock beside it cracks open. Sea water drains down a stair that was not there before.': 'The rock next to the Stone cracks open. A wet stair goes down into the dark.',
    'The ice beside it shears off, and blue light comes up from a tunnel below.': 'The ice next to the Stone breaks. A tunnel goes down, and blue light shines out of it.',
    'The clouds beside it part, and a path of mist leads away into the open sky.': 'The clouds next to the Stone open up. A path of mist leads out into the sky.',
    'Whatever is souring this Stone is at the bottom of that.': 'Something in there is making the Stone sour. Go in and stop it.',
    // the ending (what Vane says and does stays as it was)
    'The Hollow is already coming apart. Each stolen piece is drifting back to where it belongs.': 'The Hollow is falling apart. Every piece of stolen land goes back to where it belongs.',
    'You wake by the fire at Base Camp. High over the mountains something vast and slow turns once in the clouds, sings a single note, and is gone.': 'You wake up by the fire at Base Camp. High over the mountains, a great whale swims through the clouds. It sings one note, and then it is gone.',
  };
  // Pages with a changing part in them
  const RX = [
    [/^He is not here\. Five lights hang over the seat, and (\d) of them still burns?\. .*$/, (m, n) => (n === '1' ? 'Vane is not here. One light still burns above the throne, because he still holds one Stone. You cannot hurt him until you free it.' : 'Vane is not here. ' + n + ' lights still burn above the throne, one for each Stone he still holds. You cannot hurt him until you free them all.')],
    [/^A stone table with five hollows cut into it\. (.*)$/, (m, have) => 'A stone table with five empty spaces for the pieces of a blade. ' + (/^All/.test(have) ? 'You have not found any of them yet.' : 'You have found ' + have.charAt(0) + ' of them.')],
  ];

  // Titles and subtitles that sweep across the screen. Key: the original title, or title|subtitle where the title is shared.
  const BANNER = {
    'All 5 fragments found|Return to the altar in the Vault': ['All 5 pieces found', 'Return to the altar in the Vault'],
    'Two of two|The furnace roars. Ice walls run to water, and the ice bridges with them.': ['Two of two', 'The furnace is hot. The ice walls and ice bridges melt.'],
    'One of two|The furnace dies down. The cold comes back, and the ice with it.': ['One of two', 'The furnace goes out. The ice walls and ice bridges come back.'],
    'Two of two|The bell rings. Some cloud bridges thin to nothing, and new ones gather.': ['Two of two', 'The bell rings. Some cloud bridges disappear, and new ones appear.'],
  };
  const TOAST = {
    'You fall, and the wind throws you back onto the stone.': 'You fall, but the wind carries you back to safe ground.',
    'A Hollow Shade. He made these. Its shadow crawls to you. When it stops, move.': 'A Hollow Shade. Vane made these monsters. Its shadow crawls to you. When it stops, move.',
    'Its plates turn your sword. Light one of the bomb pods and lure it over the blast.': 'Its armor blocks your sword. Light one of the bomb pods and lead it over the blast.',
    'The Yeti is winded after its swings. This is your opening.': 'The Yeti is out of breath after it swings. Hit it now.',
  };
  // Words over people's heads. They are only up for about a second, so they have to be very short.
  const FLOAT = {
    'Mira: Quiet in here, isn’t it?': 'Mira: It is so quiet in here.', 'Tamsin: I heard something squelch.': 'Tamsin: I heard something!',
    'Bram: My grandfather walked this pass. He never said what he found.': 'Bram: This was my grandfather’s map.', 'Bram: Nearly there. I can smell gold.': 'Bram: We are nearly there!',
    'Tamsin: ...that is not a treasure room.': 'Tamsin: That is not treasure.', 'Wrong grave!': 'Wrong spot!', 'The sun serpent blinds him!': 'Bright sunlight blinds him!',
  };
  const CARDS = {
    'They said there was treasure at the end of Hollow Pass.': [
      'You are an explorer for hire. People pay you to lead them through wild country and bring them back alive.',
      'Today the job is three travellers, an old map, and a canyon called Hollow Pass.', 'They say there is treasure at the end of it.', 'You go first.'],
    'Then nothing.': ['Everything goes black.', 'You are lying on cold stone. You can hear your friends running away.', 'Then you hear a voice, from very far away.', '“Yes. He’s the one.”', 'Later, you feel someone carrying you through the rain.', 'Then you feel the warmth of a fire.'],
    'The last thing you see is all five Stones, turning slowly above his open hand.': ['The last thing you see is all five Stones, floating above his open hand.', 'Then you fall out of the sky.', 'You fall for a long time.', 'Something catches you.'],
  };
  // The line at the top of the screen
  const GOAL = {
    'Read the runes at the end of the canyon': 'Look at the standing stones at the end of the canyon',
    'Draw your sword': 'Draw your sword and attack',
    'The flippers have cured. Go back to Wren in Reedhaven': 'The flippers are ready. Go back to Wren in Reedhaven',
    'The flippers need a night to cure. Rest at a campfire, then go back to Wren': 'The flippers need one night to dry. Rest at a campfire, then go back to Wren',
    'Cross the causeway at low tide and touch the Coast Stone on the lighthouse rock': 'Walk to the lighthouse rock at low tide and touch the Coast Stone',
    'He is here': 'The man from the canyon is back. Hit him',
  };
  // Words on the menu and shop panels
  const PANEL = [
    ['One of the things he made. It stands still while its shadow crawls', 'A monster made by Vane. It stands still while its shadow crawls'],
    ['When you hear it rustle, turn round: a pounce you see coming never happens.', 'When you hear it rustle, turn round and it will freeze.'],
    ['Cold given a shape. It fades out', 'A ghost made of cold air. It fades out'],
    ['Walk the old road between the fires.', 'Travel straight to this campfire.'],
    ['Five Stones went sour. Set them right one at a time, in this order. Each one opens the road to the next.', 'Five Stones went sour. Fix them one at a time, in this order. Each one opens the way to the next.'],
  ];

  // ---------- The wrappers ----------
  const page = (t) => { if (typeof t !== 'string') return t; const v = LINE[t]; if (v !== undefined) return typeof v === 'function' ? v() : v; for (const [re, fn] of RX) if (re.test(t)) return t.replace(re, fn); return t; };
  const say0 = say;
  say = function (who, pages, done, topics) {
    const v = SAY[pages[0]];
    return say0(who, (v ? (typeof v === 'function' ? v(who, pages) : v) : pages).map(page), done, topics);
  };
  const banner0 = banner;
  banner = function (title, sub, ms) { const v = BANNER[title + '|' + sub] || BANNER[title]; return v ? banner0(v[0], v[1], ms) : banner0(title, sub, ms); };
  const toast0 = toast; toast = function (html, ms) { return toast0(TOAST[html] || String(html).replace('a Vault fragment (', 'a piece of the blade ('), ms); };
  // polish.js replaces floatText later in the load, so this one is wrapped only once every file is in
  document.addEventListener('DOMContentLoaded', () => { const float0 = floatText; floatText = function (str, x, y, color) { return float0(FLOAT[str] || str, x, y, color); }; });
  const cards0 = storyCards; storyCards = function (lines, done) { return cards0(CARDS[lines[0]] || lines, done); };
  const panel0 = openPanel; openPanel = function (kind, html, locked) { for (const [a, b] of PANEL) if (html.indexOf(a) >= 0) html = html.replace(a, b); return panel0(kind, html, locked); };
  const goal0 = objective;
  objective = function () {
    const o = goal0(); if (o && GOAL[o.text]) o.text = GOAL[o.text];
    if (o && o.text) o.text = o.text.replace('Find the five fragments in', 'Find the five pieces of the blade in');
    return o;
  };

  { const t = document.getElementById('titleTag'); if (t) t.textContent = 'Five Humming Stones kept this land safe. Now something is wrong with them.'; }

  STORY.keys = [].concat(Object.keys(SAY), Object.keys(LINE).filter((k) => !Object.values(LORE).some((l) => l.text.includes(k))), Object.keys(TOAST), Object.keys(FLOAT), Object.keys(CARDS), Object.keys(GOAL), PANEL.map((p) => p[0]), Object.keys(BANNER).map((k) => k.split('|').pop()));
  STORY.say = SAY; STORY.line = LINE; STORY.cards = CARDS; STORY.tables = { place, tool, beast, REEDHAVEN, MARL, BANNER, TOAST, FLOAT, GOAL, PANEL };

  // Wren's four stock lines go through the same door
  ['Welcome to Reedhaven. Few come this deep. Rest at our fire; you can travel between fires you have rested at.', 'Mind the Bog Toads. Watch for the ring on the ground and step out of it before they land.',
    'South-east of here the ground drips into a hole we call the Slime Den. Whatever you cut down there comes back as two.', 'Bring me 3 marsh reeds and I will boil you a tonic, any time your pouch has room.'].forEach((k) => { SAY[k] = () => [turn('wren', REEDHAVEN)]; STORY.keys.push(k); });
}
