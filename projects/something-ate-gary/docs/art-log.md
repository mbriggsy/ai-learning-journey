# What the art cost, and how it was asked for

Written from the ledger that `scripts/paint.mjs` keeps. 47 tries, $2.58 so far. Briggsy's limit for pictures is $30 (2026-12-31).

Both suppliers' terms let us sell what we make: OpenAI says the customer owns the output; Google says it won't claim ownership. The raw tries stay on the laptop in `C:/wt/gary-art`, with `pack.py`, which cuts and shrinks the kept ones into `public/art`.

| Picture | Model | Tries | Cost |
|---|---|---|---|
| psychic | gemini-nano-banana-3 | 2 | $0.13 |
| psychic | gpt-image-2.6-sunburst | 2 | $0.11 |
| monster | gpt-image-2.6-sunburst | 2 | $0.13 |
| thief | gpt-image-2.6-sunburst | 2 | $0.13 |
| tech | gpt-image-2.6-sunburst | 2 | $0.14 |
| superfan | gpt-image-2.6-sunburst | 2 | $0.14 |
| chief | gpt-image-2.6-sunburst | 2 | $0.13 |
| guard | gpt-image-2.6-sunburst | 2 | $0.13 |
| crew | gpt-image-2.6-sunburst | 2 | $0.12 |
| argument | gpt-image-2.6-sunburst | 2 | $0.12 |
| swapmachine | gpt-image-2.6-sunburst | 2 | $0.11 |
| nightwall | gpt-image-2.6-sunburst | 2 | $0.10 |
| locker | gpt-image-2.6-sunburst | 2 | $0.10 |
| cardroom | gpt-image-2.6-sunburst | 1 | $0.06 |
| helmets | gpt-image-2.6-sunburst | 2 | $0.09 |
| vat | gpt-image-2.6-sunburst | 1 | $0.06 |
| cardback | gpt-image-2.6-sunburst | 1 | $0.06 |
| screen | gpt-image-2.6-sunburst | 1 | $0.03 |
| scanner | gpt-image-2.6-sunburst | 1 | $0.03 |
| monitor | gpt-image-2.6-sunburst | 1 | $0.06 |
| argument2 | gpt-image-2.6-sunburst | 3 | $0.20 |
| clock | gpt-image-2.6-sunburst | 1 | $0.03 |
| bigbutton | gpt-image-2.6-sunburst | 1 | $0.03 |
| argument-layers | gemini-nano-banana-3 | 1 | $0.00 |
| argument-empty | gpt-image-2.6-sunburst | 2 | $0.11 |
| arg-chief | gpt-image-2.6-sunburst | 1 | $0.05 |
| arg-pair | gpt-image-2.6-sunburst | 1 | $0.05 |
| arg-fan | gpt-image-2.6-sunburst | 1 | $0.05 |
| arg-goo | gpt-image-2.6-sunburst | 1 | $0.05 |
| arg-right | gpt-image-2.6-sunburst | 1 | $0.05 |

## The prompts

### psychic
Shape 3:4, clear background. Sent with: cast-no-psychic.png.

The attached picture sets the art style: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, big round eyes with small pupils, grubby mustard-yellow crew jumpsuits with a round ringed-planet patch. Draw a NEW character in exactly that style and that uniform. Do not draw anyone from the attached picture.

The station's psychic, worn out by the job. A big, soft, pear-shaped man in his fifties, warm brown skin, droopy hound-dog face, huge grey walrus moustache, bags under his eyes. In the middle of his forehead he has a third eye, covered by a small black pirate eye patch on a thin strap that goes around his head. His two normal eyes are half shut and deeply unimpressed. Two fingers press his temple as if he is getting a signal he did not ask for. The other hand holds a half-eaten sandwich. An old knitted cardigan hangs open over the jumpsuit.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge. The figure fills about four fifths of the width. His name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### monster
Shape 3:4, clear background. Sent with: psychic-kept.png, monster-key.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

The second attached picture shows the character to draw. Same person, same hair, same face, same clothes. Ignore anyone else who shows at its edges. The thing that ate Gary: a lumpy magenta slime creature squeezed into a crew jumpsuit that belonged to somebody else, wearing a long wavy blond wig slightly crooked. An enormous nervous grin with far too many square teeth, eyes looking off to the side. Hands clasped under its chin, trying very hard to look innocent. Slime drips from its sleeves and cheeks.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### thief
Shape 3:4, clear background. Sent with: psychic-kept.png, thief-key.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

The second attached picture shows the character to draw. Same person, same hair, same face, same clothes. Ignore anyone else who shows at its edges. The brain thief: sharp black bob, heavy eyelids, a small smug smile, one eyebrow up. She hugs a battered red and white picnic cooler. The lid is open a crack and a pink brain peeks out in green slime that runs down the side. One finger to her lips.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### tech
Shape 3:4, clear background. Sent with: psychic-kept.png, tech-key.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

The second attached picture shows the character to draw. Same person, same hair, same face, same clothes. Ignore anyone else who shows at its edges. The swap-machine technician: bald on top with grey hair at the sides, stubble, thick neck, sweating heavily, furious, mouth open mid-shout. One hand grips a chunky yellow and black remote with a curly cable and his thumb is on a big red button. The other hand jabs a finger straight at us.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### superfan
Shape 3:4, clear background. Sent with: psychic-kept.png, superfan-key.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

The second attached picture shows the character to draw. Same person, same hair, same face, same clothes. Ignore anyone else who shows at its edges. The adult intern who is the monster's biggest fan: brown ponytail, braces, huge starstruck eyes looking slightly in different directions, mouth wide open in a delighted squeal. She hugs a lumpy home-made magenta cloth doll of a slime creature with yellow yarn hair, and holds up one crossed-fingers hand.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### chief
Shape 3:4, clear background. Sent with: psychic-kept.png, chief-key.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

The second attached picture shows the character to draw. Same person, same hair, same face, same clothes. Ignore anyone else who shows at its edges. The chief scientist: a large woman with dark brown skin, a huge grey bun, lab goggles pushed up on her forehead, gold hoop earrings, a stained pink bathrobe over her jumpsuit. Woken up and livid, mouth wide open, one eyebrow up. One hand holds a coffee mug that is spilling, the other points at somebody out of frame.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### guard
Shape 3:4, clear background. Sent with: psychic-kept.png, guard-key.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

The second attached picture shows the character to draw. Same person, same hair, same face, same clothes. Ignore anyone else who shows at its edges. The night guard: skinny, long unshaven face, wild black hair, enormous bloodshot eyes that have not closed in days with tiny pupils, mouth hanging open in dread. He grips a coffee mug in each hand, both shaking and splashing.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### crew
Shape 3:4, clear background. Sent with: psychic-kept.png.

The first attached picture sets the art style, the framing and the size of the figure: adult animated TV comedy, bold black ink outlines, flat cel colors with one soft shadow, grubby mustard-yellow crew jumpsuit with a round ringed-planet patch. Do not draw that man.

Draw a NEW character in that style and uniform. A regular crew member, the most forgettable man alive: average build, average age, light skin, neat beige side-parted hair, small dot eyes, no eyebrows to speak of, a tiny polite smile, slightly raised hand in a wave nobody will return. The other hand holds a plain beige mug. His jumpsuit is the only clean one on the station. The joke is how little there is to look at.

Half-length portrait, one figure, facing us, head and both hands in frame, cut off at the waist by the bottom edge, the same size in the frame as the man in the first picture. The name tag is blank. No words, letters or numbers anywhere. Isolated on a transparent background.

### argument
Shape 16:9. Sent with: cast.png, cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. The first attached picture shows the whole cast: a magenta slime monster in a blond wig, a ponytailed intern with braces, a big walrus-moustached psychic with an eye patch on his forehead, a black-bobbed brain thief, a bald sweaty technician, the chief in a pink bathrobe with goggles, a skinny bug-eyed night guard, and a bland beige-haired crew member. Keep each of them exactly the same person, clothes and drawing style. The second attached picture shows the station. Scene, wide shot: the morning after a murder. All eight of them stand in a loose half circle round a floor hatch and every one of them points at somebody else, all shouting at once, furious, panicked or far too pleased. The slime monster stands in the middle of them with its hands clasped, grinning and sweating. LAYOUT, important: all eight characters are inside the left two thirds of the picture, their heads between one eighth and one half of the way down. The right third of the picture is one plain, dark, empty flat metal wall with nothing on it and nobody in front of it. The bottom fifth is the plain dark metal edge of a control desk running the full width in front of everybody, with nothing on it. Magenta emergency light from the left. No words, letters, numbers or signs with writing anywhere.

### swapmachine
Shape 16:9. Sent with: cast.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. The first attached picture shows the whole cast: a magenta slime monster in a blond wig, a ponytailed intern with braces, a big walrus-moustached psychic with an eye patch on his forehead, a black-bobbed brain thief, a bald sweaty technician, the chief in a pink bathrobe with goggles, a skinny bug-eyed night guard, and a bland beige-haired crew member. Keep each of them exactly the same person, clothes and drawing style. Scene, wide shot: a brain-swapping machine first thing in the morning. The bald technician and the black-bobbed brain thief sit strapped into two dentist chairs side by side under big metal helmets full of cables, a pink brain in a glass ball between them throwing blue lightning, and each of them is making the other one's face: he is smirking with one eyebrow up, she is shouting with sweat on her forehead. The bland beige-haired crew member stands behind with one hand on a giant switch, smiling politely. LAYOUT, important: the machine and all three characters are inside the left two thirds of the picture. The right third is one plain, dark, empty flat metal wall with nothing on it. The bottom fifth is the plain dark metal edge of a control desk running the full width in front, with nothing on it. No words, letters, numbers or signs with writing anywhere.

### nightwall
Shape tall. Sent with: cast.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. The first attached picture shows the whole cast: a magenta slime monster in a blond wig, a ponytailed intern with braces, a big walrus-moustached psychic with an eye patch on his forehead, a black-bobbed brain thief, a bald sweaty technician, the chief in a pink bathrobe with goggles, a skinny bug-eyed night guard, and a bland beige-haired crew member. Keep each of them exactly the same person, clothes and drawing style. A very tall narrow picture of a wall in the crew's sleeping quarters at night, dim green light. LAYOUT, important: only the top sixth of the picture has anything happening: two bunks side by side cut into the wall, in the left one the bald technician and in the right one the skinny night guard, blankets pulled up to their noses, both pretending to sleep, each with one huge eye open looking sideways at the other. A gap of plain wall is between the two bunks. Everything below that, the lower five sixths, is one plain dark green-grey riveted metal wall panel with thin pipes running down the far left and far right edges and a few stains, dark, calm and empty. No words, letters, numbers or signs with writing anywhere.

### locker
Shape tall. Sent with: cast.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. The first attached picture shows the whole cast: a magenta slime monster in a blond wig, a ponytailed intern with braces, a big walrus-moustached psychic with an eye patch on his forehead, a black-bobbed brain thief, a bald sweaty technician, the chief in a pink bathrobe with goggles, a skinny bug-eyed night guard, and a bland beige-haired crew member. Keep each of them exactly the same person, clothes and drawing style. A very tall narrow picture of a crew locker room. LAYOUT, important: only the top sixth of the picture has anything happening: the chief in her pink bathrobe on the left and the ponytailed intern on the right lean in from the two sides, going through a dead man's things, caught in the act and staring at us. Between them hangs a framed staff photo of a handsome smiling man with long wavy blond hair. Everything below that, the lower five sixths, is one plain dented closed mustard-brown metal locker door, dark, calm and empty. No words, letters, numbers or signs with writing anywhere.

### cardroom
Shape 3:4. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. An empty room, no people. The wall where the station takes staff photos: a plain grey-violet wall with a few evenly spaced thin horizontal lines across it like a height chart, one hanging lamp at the top centre throwing a soft even pool of light, a scuffed skirting board at the bottom. Calm, even, low contrast, middle brightness, so that a figure standing in front of it stands out. No words, letters, numbers or signs with writing anywhere.

### helmets
Shape 16:9, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. A sheet of ten different round space helmets for the same crew, on a transparent background, in a strict grid of five across and two down, evenly spaced, none touching, all exactly the same size, all seen straight from the front. Every helmet is the same battered mustard-yellow shell with a thick black outline and a big dark, almost black, empty oval visor filling most of its front. Each has one silly thing on top that changes its outline: first row a rubber duck, a bent TV antenna, a propeller beanie, a traffic cone, a toilet plunger; second row a party hat, a tall chef's hat, two antlers, a cactus in a pot, a red umbrella. Nothing on the visors. No words, letters, numbers or signs with writing anywhere.

### vat
Shape 1:1, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. One object, straight from the front, isolated on a transparent background: a chunky glass specimen tank. A fat cylinder of thick glass full of bubbling pale green liquid, a heavy dented mustard-yellow metal lid with bolts, a heavy magenta-stained metal foot with a blank brass plate on it, a small dripping pipe on the side. The liquid is empty except for bubbles. A white shine down the left of the glass. A little wider than a square is wide, so it reads well very small.  No words, letters, numbers or signs with writing anywhere.

### cardback
Shape 3:4, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. One object, straight from the front, filling the frame, isolated on a transparent background: the back of a playing card. Rounded corners, thick black outline, mustard-yellow border, dark night-violet middle. In the middle a big mustard ringed planet with a bite taken out of its top right, magenta slime dripping from the bite. A few stars. No words, letters, numbers or signs with writing anywhere.

### screen
Shape wide, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. One object, straight from the front, isolated on a transparent background: a wide low wall-mounted computer screen, three times as wide as it is high. A chunky dented dark-metal frame with a bolt in each corner, the same thickness on all four sides, thick black outline. The glass is one flat, plain, very dark green with nothing on it. No words, letters, numbers or signs with writing anywhere.

### scanner
Shape wide, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. One object, straight from the front, isolated on a transparent background: a very wide flat wall button, six times as wide as it is high, with rounded ends. A chunky cream-colored plastic slab in a dark metal frame, thick black outline, scuffed at the edges, a plain empty face. At the far left end a glowing green thumbprint pad. No words, letters, numbers or signs with writing anywhere.

### monitor
Shape 1:1, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy background and character art: bold black ink outlines, flat cel colors with one soft shadow, grubby lived-in space station, dented metal, hazard stripes, pipes, rust, stains. One object, straight from the front, isolated on a transparent background: a bulky old security monitor on a wall bracket, a little wider than it is high. Dented mustard-yellow metal case the same thickness on all sides, thick black outline, a flat plain dark blue-violet glass with nothing on it, and below the glass a blank cream strip as wide as the glass. No words, letters, numbers or signs with writing anywhere.

### argument2
Shape 16:9. Sent with: argument-openai-mybvacgq1.png, cast.png.

Redraw the first attached picture as the same scene with the same eight characters, same faces, same clothes, same poses, same colors, same magenta light and same ink outlines, but with the camera pulled back and moved to the right. All eight characters now stand closer together and fit completely inside the left 66 percent of the picture, with nobody and nothing of theirs past that line. The right 32 percent is one plain, dark, empty flat metal wall. The bottom fifth stays the plain dark empty metal desk edge across the full width. The second attached picture shows the faces up close. Everyone is still pointing at somebody else and shouting, and the slime monster still grins with clasped hands in the middle. No words, letters, numbers or signs with writing anywhere.

### clock
Shape wide, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy art: bold black ink outlines, flat cel colors with one soft shadow, dented metal, hazard stripes, rust, stains. One object, straight from the front, isolated on a transparent background: a wide low digital wall clock, two and a half times as wide as it is high, hanging from two short chains at the top. Chunky dented mustard-yellow metal case with thick black outline and a bolt in each corner. The display is one flat, plain, almost black glass with nothing on it. No words, letters, numbers or signs with writing anywhere.

### bigbutton
Shape wide, clear background. Sent with: cast-no-psychic.png.

Adult animated TV comedy art: bold black ink outlines, flat cel colors with one soft shadow, dented metal, hazard stripes, rust, stains. One object, straight from the front, isolated on a transparent background: a very wide flat industrial push button, six times as wide as it is high, with rounded corners. The button face is one chunky glossy mustard-yellow slab, plain and empty, a little scuffed at the edges, set in a thin dark metal frame with small black and yellow hazard stripes only at the far left and far right ends. Thick black outline. No words, letters, numbers or signs with writing anywhere.

### argument-layers
Shape 16:9. Sent with: argument2-openai-mybvcc9a1.png. Refused by the supplier's filter; not used.

Decompose the attached picture into exactly 5 full-canvas layers, pixel-aligned with the original, keeping the original drawing unchanged:
(0) the room with every person and creature removed and the wall, window, floor, hatch and desk behind them painted in; the dark wall and the desk edge stay as they are,
(1) the slime monster in the blond wig and the big moustached man with the eye patch on his forehead, isolated at their exact original position and size on a transparent background,
(2) the skinny man with two mugs, the beige-haired man with the mug, and the ponytailed intern with the doll, isolated at their exact original position and size on a transparent background,
(3) the woman in the pink bathrobe, isolated at her exact original position and size on a transparent background,
(4) the bald man with the remote and the black-bobbed woman with the red cooler, isolated at their exact original position and size on a transparent background.
Return all 5 images.

### argument-empty
Shape 16:9. Sent with: argument2-openai-mybvcc9a1.png.

The attached picture, unchanged in every way except one: the eight characters are gone, and so are their shadows and reflections of them. Paint in what is behind them: the round window with stars and the purple planet, the curved wall with pipes and hazard stripes, the control boxes, the floor plates and the round floor hatch with its yellow and black ring. Keep the camera, the size and position of every pipe, lamp, window, wall panel, hatch and the desk edge exactly the same as in the attached picture, line for line. Same magenta lamp light from the left, same ink outlines and colors. The plain dark wall on the right and the plain dark desk edge along the bottom stay as they are. No words, letters or numbers anywhere.

### arg-chief
Shape 16:9, clear background. Sent with: argument2-openai-mybvcc9a1.png.

Cut-out from the attached picture. Keep only the woman in the pink bathrobe with the big grey bun, far left. Everything else is gone: every other character, the room, the floor, the wall, the desk, shadows and reflections. The background is fully transparent. What is kept stays exactly where it is on the canvas, at exactly the same size, in exactly the same pose, colors and ink outlines, line for line. Parts of them that somebody else was standing in front of are drawn in complete. Nothing is moved, centred or enlarged.

### arg-pair
Shape 16:9, clear background. Sent with: argument2-openai-mybvcc9a1.png.

Cut-out from the attached picture. Keep only the skinny wild-haired man with a mug in each hand and the beige-haired man with one mug, second and third from the left. Everything else is gone: every other character, the room, the floor, the wall, the desk, shadows and reflections. The background is fully transparent. What is kept stays exactly where it is on the canvas, at exactly the same size, in exactly the same pose, colors and ink outlines, line for line. Parts of them that somebody else was standing in front of are drawn in complete. Nothing is moved, centred or enlarged.

### arg-fan
Shape 16:9, clear background. Sent with: argument2-openai-mybvcc9a1.png.

Cut-out from the attached picture. Keep only the ponytailed young woman with braces who holds the magenta doll, with her pointing arm. Everything else is gone: every other character, the room, the floor, the wall, the desk, shadows and reflections. The background is fully transparent. What is kept stays exactly where it is on the canvas, at exactly the same size, in exactly the same pose, colors and ink outlines, line for line. Parts of them that somebody else was standing in front of are drawn in complete. Nothing is moved, centred or enlarged.

### arg-goo
Shape 16:9, clear background. Sent with: argument2-openai-mybvcc9a1.png.

Cut-out from the attached picture. Keep only the magenta slime monster in the blond wig with the slime puddle at its feet, and the big moustached man in the cardigan with the eye patch on his forehead and the sandwich. Everything else is gone: every other character, the room, the floor, the wall, the desk, shadows and reflections. The background is fully transparent. What is kept stays exactly where it is on the canvas, at exactly the same size, in exactly the same pose, colors and ink outlines, line for line. Parts of them that somebody else was standing in front of are drawn in complete. Nothing is moved, centred or enlarged.

### arg-right
Shape 16:9, clear background. Sent with: argument2-openai-mybvcc9a1.png.

Cut-out from the attached picture. Keep only the bald sweating man with the remote and its curly cable, and the black-bobbed woman with the red cooler, on the right. Everything else is gone: every other character, the room, the floor, the wall, the desk, shadows and reflections. The background is fully transparent. What is kept stays exactly where it is on the canvas, at exactly the same size, in exactly the same pose, colors and ink outlines, line for line. Parts of them that somebody else was standing in front of are drawn in complete. Nothing is moved, centred or enlarged.
