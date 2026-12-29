/**
 * The gangsters' faces: hand-drawn ink busts, one per cast member.
 *
 * Same hand as the art in public/assets: black shapes, one hard light from the
 * right, a halftone glow behind. Each has its own outline and glow colour, so a
 * face still reads at strip size. None glows red or gold: on this board red means
 * mob and gold means citizen, and a face must never hint at either.
 */

const INK = '#09080b';
const LIT = '#efd9ab';
const MID = '#a98658';
const DIM = '#5d4a35';

interface Portrait {
  glow: string;
  /** Behind the figure: smoke. */
  back?: string;
  figure: string;
}

// ── Shared anatomy ─────────────────────────────────────────────────
// Drawn on a 240 x 260 sheet, face centred on x = 120, chin at y = 170.

const fill = (d: string, color = INK) => `<path d="${d}" fill="${color}"/>`;
const line = (d: string, color = LIT, width = 1.6, opacity = 1) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" opacity="${opacity}"/>`;
const dot = (x: number, y: number, r: number, color = INK) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const wide = (k: number, inner: string) => `<g transform="translate(${120 - 120 * k} 0) scale(${k} 1)">${inner}</g>`;
const tilt = (deg: number, inner: string) => `<g transform="rotate(${deg} 120 92)">${inner}</g>`;
const smoke = (d: string) =>
  `<g class="portrait__smoke">${line(d, 'url(#SMOKE)', 8, 0.8)}${line(d, LIT, 1.6, 0.55)}</g>`;

const HEAD = fill('M84 100C81 120 85 138 92 149C99 161 110 171 120 171C130 171 142 161 148 149C155 138 159 120 156 100C156 68 141 52 120 52C99 52 84 68 84 100Z');
const HEAD_SLIM = fill('M87 100C85 118 88 134 95 146C102 158 112 169 120 169C128 169 138 158 145 146C152 134 155 118 153 100C152 70 139 56 120 56C101 56 88 70 87 100Z');

const EAR = fill('M156 110C162 106 165 112 163 119C161 126 157 130 154 130Z', LIT) + line('M158 113C161 113 161 119 158 124', INK, 1.4);
const EAR_FAR = fill('M84 110C78 106 75 112 77 119C79 126 83 130 86 130Z') + line('M80 111C77 113 78 122 82 127', DIM, 1.4);

// The lit side of a face: cheek and jaw, nose, chin, and a thin edge on the dark side.
const CHEEK = fill('M133 117C142 119 151 114 156 107C157 124 153 139 147 149C141 159 131 168 122 170C127 164 132 160 134 153C130 147 133 140 137 135C141 130 139 122 133 117Z', LIT);
const NOSE = fill('M121 104C124 112 127 119 129 125C131 130 128 133 122 133C119 133 117 132 116 131C120 130 122 128 122 125C121 118 120 111 121 104Z', LIT);
const FAR_EDGE = fill('M85 122C86 134 89 143 94 150C99 158 105 164 111 167C101 158 95 146 92 134C90 129 87 125 85 122Z', DIM);

const EYES = fill('M127 110.5C133 106 141 105.6 148 107.4C144 112 134 113.6 127 110.5Z', LIT) + dot(138, 108.6, 2.9) +
  fill('M93 108.4C99 105.6 107 106 112 109.4C107 112.6 98 112 93 108.4Z', MID) + dot(103, 109, 2.7);

const CHEEK_HER = fill('M131 119C140 121 149 116 153 107C154 124 150 137 144 146C138 156 130 164 121 168C126 162 130 158 131 153C130 148 131 142 135 136C138 130 137 123 131 119Z', LIT);
const NOSE_HER = fill('M121 106C123 113 126 119 127 124C128 128.5 126 130.5 122 130.5C120 130.5 118 130 117 129C120 128 121.5 127 121.5 124C121 118 120.5 112 121 106Z', LIT);
const LIPS = fill('M108 144.5C112 140 117 139.6 120 142C123 139.6 128 140 132 144.5C126 146 114 146 108 144.5Z', '#8f2f45') +
  fill('M110 146.4C116 147.6 125 147.6 130 146.4C127 153.6 113 153.6 110 146.4Z', '#c4506a') + line('M121 150.5C124 150.6 126 150 127.4 149', '#f3b9b9', 1.4);
const EYES_HER = fill('M127 110.6C132 105.6 141 105 148 108C143 112.6 133 114 127 110.6Z', LIT) + dot(137.6, 108.8, 3.1) +
  line('M126 110C131 103.6 142 102.6 151 105.6', INK, 2.6) + line('M127 99.5C133 94 142 93.6 149 98', LIT, 1.5) +
  fill('M93 108.4C99 104.8 107 105.6 112 109.6C107 112.8 98 112.4 93 108.4Z', MID) + dot(103, 109, 2.8) + line('M92 99C98 94.6 106 95 112 99.5', DIM, 1.4);
const FACE_HER = CHEEK_HER + NOSE_HER + LIPS + EYES_HER + line('M88 122C90 138 98 153 111 165', DIM, 2);

// Shoulders.
const jacket = (w = 0) =>
  fill(`M${18 - w} 264C${20 - w} 222 ${38 - w} 206 72 196L98 180L142 180L168 196C${202 + w} 206 ${220 + w} 222 ${222 + w} 264Z`) +
  line(`M150 186L170 197C${202 + w} 207 ${218 + w} 224 ${221 + w} 262`, LIT, 2.4) +
  line(`M${20 - w} 262C${24 - w} 224 ${40 - w} 208 70 198`, DIM, 1.6);
const NECK = fill('M97 146L95 190L145 190L143 146Z') + fill('M143 154C142 166 143 178 146 188L133 195C137 183 138 170 134 161Z', LIT);
const SHIRT = fill('M98 184L120 220L143 184L148 194L130 264L110 264L92 194Z', LIT) + fill('M98 184L92 194L110 264L118 264L119 220Z', MID);
const tie = (color: string) => fill('M113 210L127 210L130 218L125 225L130 264L110 264L115 225L110 218Z', color);
const bowTie = (color: string) => fill('M120 209C110 199 99 199 96 203L96 219C99 223 110 223 120 213C130 223 141 223 144 219L144 203C141 199 130 199 120 209Z', color) +
  line('M128 210L140 204M128 212L140 218', INK, 1.2) + dot(120, 211, 4, INK);
const LAPELS = fill('M92 193L74 204L84 216L78 221L106 264L114 264Z') + fill('M148 193L166 204L156 216L162 221L134 264L126 264Z') +
  line('M92 194L75 204L85 216L79 221L106 262', DIM, 1.5) + line('M148 194L165 204L155 216L161 221L134 262', LIT, 1.8);
const suit = (neckwear: string, w = 0) => jacket(w) + NECK + SHIRT + neckwear + LAPELS;

/** Bare shoulders and a dark gown. */
const GOWN = fill('M34 264C36 226 56 210 88 200L103 184L137 184L152 200C184 210 204 226 206 264Z') +
  fill('M101 146L102 192L138 192L139 146Z') +
  fill('M139 152C138 168 139 180 144 190C150 198 162 202 174 207C188 213 198 224 202 240C188 226 170 220 152 218C138 216 131 206 128 194C133 184 134 170 131 160Z', LIT) +
  line('M112 206C118 209 124 209 130 206', MID, 1.4) + line('M38 250C44 226 62 213 90 202', DIM, 1.6);

const FEDORA =
  fill('M84 86C84 62 88 42 101 35C109 31 114 38 120 40C127 38 133 30 143 35C154 42 157 64 157 86Z') +
  fill('M143 36C153 43 156 62 157 78L145 80C147 64 147 48 139 38Z', LIT) + line('M126 44C131 50 133 58 132 68', DIM, 2) +
  fill('M104 40C110 40 113 47 112 55C108 50 104 46 100 46Z', DIM) +
  line('M84 73C108 79 134 79 157 73', MID, 1.3) +
  fill('M50 96C64 82 90 85 120 85C152 85 176 80 192 90C184 103 158 106 122 106C88 106 62 107 50 96Z') +
  fill('M192 90C184 103 158 106 122 106C146 102 168 98 180 90C184 88 189 88 192 90Z', LIT) +
  line('M50 96C62 88 78 86 96 86', DIM, 1.5);

// ── The faces ──────────────────────────────────────────────────────

const FACES = {
  /** Butcher: straw boater, moustache, striped apron. */
  brisket: {
    glow: '#93a53a',
    figure: jacket(12) + wide(1.35, NECK) + fill('M84 176L120 204L156 176L164 192L146 212L94 212L76 192Z', LIT) + fill('M84 176L76 192L94 212L120 212L120 204Z', MID) +
      fill('M66 206C84 214 156 214 174 206L188 264L52 264Z', LIT) + fill('M66 206C78 212 92 213 104 213.4L98 264L52 264Z', MID) +
      line('M84 212L74 262M104 214L99 262M126 214L128 262M146 213L154 262M166 209L180 262', '#3a4312', 5.5) + line('M68 206L78 186M172 206L162 186', MID, 4) +
      wide(1.18, EAR + EAR_FAR + HEAD + CHEEK + FAR_EDGE + EYES) + line('M124 103C134 100 146 100 156 104', INK, 4.4) + fill('M121 106C126 114 131 119 133 125C135 132 130 134.6 122 134.6C117 134.6 113 133 112 131C118 130 120 127 120 123C119 117 120 111 121 106Z', LIT) +
      `<path d="M121 137C112 131 98 134 90 143C84 150 80 156 84 160C94 158 108 156 121 147C134 156 148 158 159 160C163 156 158 149 152 142C144 133 130 131 121 137Z" fill="${INK}" stroke="${LIT}" stroke-width="1.5" stroke-linejoin="round"/>` + line('M128 141C138 142 146 147 153 155M125 145C132 149 139 152 146 155', MID, 1.2) + line('M114 141C104 142 96 147 90 155M117 145C110 149 103 152 96 155', DIM, 1.2) +
      tilt(4, fill('M84 38L157 38L160 78L81 78Z', LIT) + fill('M84 38L102 38L99 78L81 78Z', MID) + line('M106 45L156 45M106 51L156 51', MID, 0.9) + fill('M82.6 59L158.6 59L160 78L81 78Z', '#3a4312') + line('M106 68L154 68', '#93a53a', 2.4) +
        fill('M44 80C66 74 176 74 198 80C202 84 198 89 192 90C160 98 82 98 50 90C42 89 40 84 44 80Z', LIT) + fill('M44 80C58 77 80 76 102 76L98 95C80 94 64 93 50 90C42 89 40 84 44 80Z', MID) + line('M106 82L192 83M106 88L180 88', MID, 0.9) +
        fill('M50 90C82 98 160 98 192 90C172 106 148 106 121 106C94 106 70 106 50 90Z')),
  },
  /** Torch singer: finger waves and a cigarette holder. */
  velvet: {
    glow: '#a556dc',
    back: smoke('M182 148C196 134 178 122 194 104C206 90 190 76 204 54'),
    figure: GOWN + HEAD_SLIM + fill('M126 92C132 87 142 88 149 94C152 99 153 104 153 108C146 102 134 102 127 107Z', LIT) + FACE_HER +
      fill('M118 42C88 42 70 62 71 92C71 108 63 120 70 136C76 150 90 154 96 146C88 136 88 122 91 110C93 100 104 98 112 88C116 82 118 78 119 74C124 86 140 88 150 98C156 108 154 124 150 136C148 146 158 154 167 144C176 132 168 118 169 98C172 64 150 42 118 42Z', MID) +
      fill('M118 42C150 42 172 64 169 98C168 118 176 132 167 144C158 154 148 146 150 136C154 124 156 108 150 98C140 88 124 86 119 74C126 64 124 52 118 42Z', LIT) +
      line('M132 47C126 58 140 66 152 70C162 74 166 82 160 90', INK, 1.6) + line('M146 53C144 60 154 64 162 72', INK, 1.4) + line('M152 100C162 104 168 112 162 122C158 130 162 138 168 140', INK, 1.5) + line('M124 62C128 74 144 78 154 86', INK, 1.3) +
      line('M104 46C110 58 96 68 84 74C74 80 74 90 80 96', INK, 1.6) + line('M88 104C78 110 74 118 80 128C84 136 80 142 74 142', INK, 1.5) + line('M112 60C108 72 92 78 84 90', INK, 1.3) +
      line('M150 150L149 156', LIT, 1.4) + fill('M149 156L153.5 164L149 174L144.5 164Z', LIT) +
      line('M129 148L176 150', INK, 5) + line('M129 147L170 149', LIT, 2) + line('M170 149.4L182 150', '#ffab5e', 3.4),
  },
  /** Boxer: no neck, a flat nose, a plaster, a towel. */
  canvas: {
    glow: '#d9772b',
    figure: jacket(14) + wide(1.5, NECK) +
      wide(1.2, EAR + EAR_FAR + HEAD + CHEEK + FAR_EDGE) + dot(168, 118, 5, LIT) + line('M163 113C169 113 170 121 164 125', INK, 1.6) +
      fill('M128 74C142 70 158 78 162 100C152 97 142 97 132 103C129 95 126 84 128 74Z', LIT) +
      fill('M77 92C74 58 96 44 121 44C148 44 168 60 163 94C158 84 150 78 140 76C122 74 104 76 92 80C84 84 80 88 77 92Z') + line('M142 50C152 56 159 66 160 78M134 48C146 54 153 64 155 74M126 47C138 52 146 60 149 71', LIT, 1.4) + line('M100 52C90 58 84 68 82 80M108 49C98 56 92 64 90 74', DIM, 1.4) +
      line('M124 104C134 100 146 100 158 105', INK, 5) + line('M84 105C94 101 104 102 112 106', DIM, 3) +
      fill('M127 111.4C133 107.4 142 107 149 108.6C145 112.6 134 114 127 111.4Z', LIT) + dot(138, 110, 2.8) + line('M126 108.6C133 105.6 143 105.4 151 107', INK, 2.6) + line('M129 117C136 120 144 119 150 115', INK, 1.6) +
      fill('M90 110C97 107 106 107.4 112 110.6C106 113.4 97 113.6 90 110Z', MID) + dot(102, 110.4, 2.6) +
      fill('M119 104C127 107 122 114 128 120C137 125 137 134 126 135C118 135.4 110 134 109 131C115 129.6 119 127 116.6 121C115 115 121 111 119 104Z', LIT) + line('M112 131C115 133 118 133 120 131', INK, 1.4) +
      `<g transform="rotate(-24 146 92)"><rect x="133" y="87.4" width="27" height="9.4" rx="4.7" fill="${LIT}" stroke="${INK}" stroke-width="1.8"/><path d="M142.4 88V96.4M150.6 88V96.4" stroke="${INK}" stroke-width="1.1"/></g>` +
      fill('M102 146C112 150 130 150 144 143C141 159 109 162 102 146Z', LIT) + line('M103 147.6C114 153 130 152.6 142.6 146.4', INK, 1.4) + fill('M118 151L124 151L123.6 157.4L118.6 157.4Z') + line('M147 139C149.6 142 149.6 145 147 147', INK, 1.6) +
      fill('M70 178C58 186 50 204 50 264L92 264C90 232 92 206 104 192C92 190 78 186 70 178Z', MID) + fill('M170 178C182 186 190 204 190 264L148 264C150 232 148 206 136 192C148 190 162 186 170 178Z', LIT) +
      line('M62 194C74 200 86 202 97 201M53 246L91 246M53 252L91 252', DIM, 1.6) + line('M178 194C166 200 154 202 143 201M187 246L149 246M187 252L149 252', '#d9772b', 2.4) + line('M160 210L158 236M172 208L174 236', MID, 1.2),
  },
  /** Night nurse: folded cap, hair pinned up, eyes half shut. */
  gauze: {
    glow: '#23a39b',
    figure: jacket(-14) + fill('M101 146L99 190L141 190L139 146Z') + fill('M139 152C138 166 139 178 142 188L130 195C134 184 134 170 130 160Z', LIT) +
      fill('M99 182L120 210L141 182L156 194L138 222L120 210L102 222L84 194Z', LIT) + fill('M99 182L84 194L102 222L120 210Z', MID) + line('M120 212L120 262', DIM, 1.4) + dot(126, 232, 2.4, LIT) + dot(126, 250, 2.4, LIT) +
      line('M97 200C92 216 96 232 108 238C116 242 124 240 130 236', '#23a39b', 3) + line('M144 200C150 214 146 230 134 236', '#23a39b', 3) + dot(132, 238, 6, LIT) + dot(132, 238, 3) +
      HEAD_SLIM + fill('M126 94C133 88 143 89 150 96C152 100 153 104 153 108C146 102 134 102 127 107Z', LIT) + CHEEK_HER + NOSE_HER + LIPS + line('M88 122C90 138 98 153 111 165', DIM, 2) +
      fill('M127 111C133 109 142 109 148 110C143 113.6 133 114.4 127 111Z', LIT) + dot(138, 111, 2.5) + line('M125.6 110C132 105.4 143 105.4 151 108.4', INK, 3.4) + line('M129 118C135 121 142 120 147 116.6', INK, 1.4) + line('M127 101C133 97 142 97 149 101.6', INK, 2.2) +
      fill('M93 110.4C99 108.6 107 109 112 111C107 113.6 98 113.4 93 110.4Z', MID) + dot(103, 111, 2.4) + line('M92 109.6C98 106 107 106 113 109.6', DIM, 1.8) +
      fill('M80 124C70 80 86 56 120 56C154 56 170 80 160 124C164 134 156 142 150 138C156 122 154 104 146 92C136 84 126 84 119 88C110 84 100 86 94 94C86 106 84 122 90 138C84 142 76 134 80 124Z', '#6b3a24') + fill('M126 57C156 59 169 82 160 124C164 134 156 142 150 138C156 122 154 104 146 92C138 85 130 84 124 86C134 78 134 66 126 57Z', '#b8693f') +
      line('M138 66C152 76 160 94 157 122M130 72C146 78 154 92 156 108', INK, 1.4) + line('M104 66C90 76 82 94 84 122', INK, 1.4) +
      fill('M76 66C80 44 98 32 121 32C146 32 162 44 166 66L158 74C146 62 134 59 121 59C108 59 96 62 84 74Z', LIT) + fill('M76 66C80 44 98 32 112 32.6C104 40 100 50 100 61C94 64 89 68 84 74Z', MID) + line('M80 62C90 50 104 46 121 46C138 46 152 50 162 62', INK, 1.3) +
      line('M127 36L127 44M123 40L131 40', '#177a73', 3.2),
  },
  /** Undertaker: top hat, hollow cheeks, a white flower. */
  hearse: {
    glow: '#7f93ad',
    figure: suit('', -6) + fill('M97 160L100 200L120 206L140 200L143 160L137 178C128 186 112 186 103 178Z', LIT) + fill('M97 160L100 200L120 206L119 184C112 184 106 182 103 178Z', MID) + fill('M106 198L120 206L134 198L137 212L120 208L103 212Z', '#2a333f') +
      EAR + EAR_FAR + HEAD_SLIM +
      fill('M134 116C142 118 149 114 153 107C154 120 151 130 147 138C142 134 139 128 138 123C137 120 136 118 134 116Z', LIT) + fill('M146 142C140 154 131 165 121 168.6C126 162 129 157 130 152C135 151 141 147 146 142Z', LIT) +
      fill('M121 104C124 113 128 120 129 127C130 132 127 134.4 122 134.4C119 134.4 117 133 116 132C120 131 121.6 129 121.6 126C121 119 120 111 121 104Z', LIT) + line('M88 118C88 130 92 138 98 142C100 152 106 160 112 165', DIM, 2.2) +
      line('M109 148.6C116 146.6 125 146.6 132 149.4', MID, 2.8) + line('M115 154.6C119 156 125 156 128.6 154.4', LIT, 1.5) +
      fill('M127 111C133 107.4 141 107 147.6 109.6C142 113.6 133 114 127 111Z', LIT) + dot(137.6, 110, 2.7) + line('M126 109.6C132 104.6 142 104.4 150 108.6', INK, 2.8) + line('M128 117.4C134 120.4 141 119.6 146 116', INK, 1.4) + fill('M93 110C99 107 107 107.6 112 111C107 113.6 98 113.4 93 110Z', MID) + dot(103, 110.4, 2.5) +
      fill('M84 90C88 66 84 36 82 12C102 6 140 6 160 12C157 36 153 66 157 90Z') + fill('M138 7.6C146 8.4 154 10 160 12C157 36 153 66 156 80L144 82C143 58 146 30 138 7.6Z', LIT) + line('M92 16C94 36 96 54 95 72', DIM, 2.4) + fill('M85.6 72C108 79 134 79 154.6 72L156.6 88L84 88Z', '#3b4654') + line('M85.6 72C108 79 134 79 154.6 72', MID, 1.2) +
      fill('M56 82C66 90 92 90 120 90C150 90 176 90 186 82C190 94 164 104 121 104C78 104 52 94 56 82Z') + fill('M186 82C190 94 164 104 126 104C152 100 176 96 184 86Z', LIT) + line('M55 86C56 94 68 98 84 101', DIM, 1.5) +
      [[176, 224], [170, 219], [171, 228], [181, 219], [182, 228], [176, 215], [176, 232]].map(([x, y]) => dot(x, y, 4.8, LIT)).join('') + dot(176, 223, 3, '#7f93ad'),
  },
  /** Cabbie: peaked cap with a badge, leather collar, a toothpick. */
  jitney: {
    glow: '#4f7fd9',
    figure: jacket(4) + wide(1.15, NECK) + fill('M94 182L120 212L146 182L152 196L130 224L128 264L112 264L110 224L88 196Z', LIT) + fill('M94 182L88 196L110 224L112 264L119 264L120 212Z', MID) + line('M120 214L120 262', INK, 1.5) +
      fill('M88 186L62 202L74 232L112 262L112 238Z') + fill('M152 186L178 202L166 232L128 262L128 238Z') + line('M89 188L63 203L75 231L111 260', DIM, 1.8) + line('M151 188L177 203L165 231L129 260', LIT, 2.2) + line('M156 196L168 204L160 224', LIT, 1.2) + line('M186 208C196 214 204 224 207 236M176 240L200 246', LIT, 1.4) +
      EAR + EAR_FAR + HEAD + CHEEK + NOSE + FAR_EDGE + EYES + line('M125 104.6C132 100 143 99.4 151 102.6', INK, 3.4) +
      fill('M106 143C114 146 126 145.6 136 140C135 152 128 157 120 156.6C112 156 107 151 106 143Z', INK) + fill('M106 143C114 146 126 145.6 136 140C135.6 145 134 148 132 150C124 152 113 151 108 148Z', LIT) + line('M113 145.6L113.6 150.6M120 146L120.4 151.4M127.4 144.4L128 151', INK, 0.8) + line('M138 137C140.6 139 141 142 139 144', INK, 1.5) + line('M128 149L157 155', LIT, 2) +
      [[141, 151], [136, 157], [146, 144], [131, 163], [143, 146], [139, 154]].map(([x, y]) => dot(x, y, 0.8)).join('') +
      tilt(-6, fill('M74 76C60 58 82 40 120 38C158 40 182 58 168 76C156 84 140 84 121 84C102 84 86 84 74 76Z', '#1c2c52') + fill('M126 38C160 41 181 59 168 76C160 81 152 83 144 83.4C156 66 146 48 126 38Z', LIT) + line('M74 76C60 58 82 40 120 38', DIM, 1.5) +
        fill('M80 74C104 82 138 82 162 74L160 92L82 92Z') + line('M80 75C104 83 138 83 162 75', LIT, 1.4) +
        `<path d="M121 64L130 68V76C130 82 126 86 121 88C116 86 112 82 112 76V68Z" fill="${LIT}" stroke="${INK}" stroke-width="1.6"/>` + line('M117 74L125 74M117 78.6L125 78.6', INK, 1.4) +
        fill('M78 90C98 84 144 84 164 90C170 100 160 108 146 106C130 102 112 102 96 106C82 108 72 100 78 90Z') + fill('M164 90C170 100 160 108 146 106C140 104 134 103.4 128 103C142 101 154 97 160 88.8Z', LIT)),
  },
  /** Bookkeeper: eyeshade, round spectacles, a bow tie. */
  ledger: {
    glow: '#3fa35c',
    figure: jacket(-8) + NECK + fill('M98 184L74 200L88 264L152 264L166 200L143 184L120 208Z', LIT) + fill('M98 184L74 200L88 264L119 264L120 208Z', MID) + line('M120 222L120 262M100 212L104 262M140 212L136 262', DIM, 1) +
      line('M86 196C80 216 84 240 92 262', INK, 6) + line('M154 196C160 216 156 240 148 262', INK, 6) + bowTie('#2c6b40') +
      EAR + EAR_FAR + HEAD_SLIM + CHEEK_HER + NOSE_HER + line('M88 122C90 138 98 153 111 165', DIM, 2) + line('M112 150C118 147.6 124 147.6 131 149.4', MID, 2.6) + line('M116 156C120 157 125 157 128 155', LIT, 1.6) +
      fill('M85 96C78 62 98 44 124 45C150 46 160 66 155 96C140 86 104 84 85 96Z') + line('M128 50C142 55 150 66 152 80M118 49C134 54 143 64 146 78M108 50C124 54 134 62 138 76', LIT, 1.4) + line('M98 54C90 62 87 72 87 82', DIM, 1.8) +
      dot(139, 112, 14.4) + dot(101, 112, 14.4) + `<circle cx="139" cy="112" r="13" fill="#1d3a28" stroke="${LIT}" stroke-width="2.6"/><circle cx="101" cy="112" r="13" fill="#101a14" stroke="${MID}" stroke-width="2.4"/>` +
      fill('M131 121.8L144 100.2C148 102 150.6 105 151.4 109L140 124C136.6 124.3 133.4 123.4 131 121.8Z', LIT) + fill('M95 121.4L104 100.4C107 101 109 102 110.6 103.6L101 124C98.6 123.8 96.6 123 95 121.4Z', MID) + line('M114 109C117.6 106.4 122.6 106.4 126 109', LIT, 2.4) +
      fill('M82 84C104 76 136 76 158 84L158 92C136 86 104 86 82 92Z', INK) + line('M82 85C104 77 136 77 158 85', LIT, 1.6) +
      `<path d="M80 90C104 82 136 82 160 90C172 98 180 106 182 114C160 100 82 98 58 114C60 106 68 98 80 90Z" fill="#2f8a4c" stroke="${INK}" stroke-width="1.4"/>` + fill('M130 84.4C142 85.4 152 87.4 160 90C172 98 180 106 182 114C172 107.6 158 104.4 142 102.6C142 96 138 90 130 84.4Z', '#a6dcae') + line('M66 105C74 98 82 94 92 91', '#1a5430', 2),
  },
  /** Newsie: big cap, freckles, a pencil behind the ear. */
  scoop: {
    glow: '#c2308a',
    figure: jacket(-16) + wide(0.9, NECK) + fill('M101 184L120 212L139 184L146 194L132 222L120 212L108 222L94 194Z', LIT) + fill('M101 184L94 194L108 222L120 212Z', MID) + fill('M112 214L128 214L134 246L120 262L106 246Z', '#6d1d4e') +
      line('M96 196L108 262M144 196L132 262', DIM, 1.6) + line('M144 196L132 262', LIT, 2) +
      EAR + EAR_FAR + HEAD_SLIM + CHEEK_HER + line('M88 122C90 138 98 153 111 165', DIM, 2) + fill('M121 108C123 114 127 119 128 123.4C129 127.4 126 129.6 122 129.6C119.6 129.6 117.6 129 116.6 127.6C119.6 127 121 125.4 121 123C120.6 118 120.4 113 121 108Z', LIT) +
      fill('M126 111.6C131 104.6 142 104 148.6 108.6C144 114.6 133 116 126 111.6Z', LIT) + dot(137.6, 109.6, 3.7) + dot(139, 108.2, 1, LIT) + fill('M92 109.4C98 104 107 105 112.6 110.6C107 114.4 98 114 92 109.4Z', MID) + dot(103, 109.6, 3.5) + line('M127 101C133 95.6 142 95.6 148.6 99.6', INK, 2.8) +
      [[135, 124], [140, 122], [144, 125], [138, 128], [146, 120]].map(([x, y]) => dot(x, y, 1)).join('') +
      fill('M106 142C114 147 127 147 137 140C135.6 154 109 157 106 142Z', LIT) + line('M107.6 145.6C116 151 128 150.6 136 144.4', INK, 1.3) + fill('M118.6 143.6L125.4 143.4L125 149.6L119 149.6Z', LIT) + line('M122 145L122 149.4', INK, 1) +
      `<g transform="translate(9 5) rotate(-32 160 106)"><path d="M144 102.6H176L184 106L176 109.4H144Z" fill="#e0a13c" stroke="${INK}" stroke-width="1.6"/><path d="M176 102.6L184 106L176 109.4Z" fill="${LIT}"/><path d="M144 102.6H150V109.4H144Z" fill="#c4506a"/></g>` +
      tilt(3, fill('M64 86C48 56 82 30 122 30C162 30 194 56 178 86C166 95 144 93 121 93C98 93 76 95 64 86Z') + fill('M142 32.6C172 40 191 62 178 86C168 92 156 92.6 146 92.6C158 74 158 50 142 32.6Z', LIT) + line('M154 41C168 52 172 70 164 90', INK, 1.5) + line('M122 31C132 46 134 72 130 92M122 31C106 44 96 68 98 92', DIM, 1.7) + dot(122, 30, 4.6) + line('M58 62C62 48 76 38 94 34', DIM, 1.6) +
        fill('M78 90C98 82 144 82 166 90C166 104 146 108 122 108C98 108 78 104 78 90Z') + fill('M166 90C166 104 146 108 122 108C142 104 154 99 159 88Z', LIT)),
  },
  /** Landlady: silver bun, pearls, a lace collar. */
  doily: {
    glow: '#d0628f',
    figure: jacket(-10) + fill('M101 146L99 192L141 192L139 146Z') + fill('M139 152C138 166 139 178 142 190L130 196C134 184 134 170 130 160Z', LIT) +
      [[70, 208], [82, 218], [96, 225], [112, 229], [128, 229], [144, 225], [158, 218], [170, 208]].map(([x, y], i) => dot(x, y, 10.5, i > 3 ? LIT : MID) + dot(x, y + 3, 2.2) + dot(x - 4, y - 1, 1.3) + dot(x + 4, y - 1, 1.3)).join('') +
      fill('M99 180C86 184 72 192 64 204C80 216 100 222 120 222L120 204C110 200 102 192 99 180Z', MID) + fill('M141 180C154 184 168 192 176 204C160 216 140 222 120 222L120 204C130 200 138 192 141 180Z', LIT) + line('M76 203C90 212 104 215 119 215', DIM, 1.2) + line('M164 203C150 212 136 215 121 215', MID, 1.2) +
      `<ellipse cx="120" cy="208" rx="8.4" ry="10" fill="#7a2f52" stroke="${LIT}" stroke-width="2.2"/>` + fill('M121 201C125 203 126 208 124.6 212C123.4 208 122.4 204.6 121 201Z', '#f0c4d8') +
      HEAD_SLIM + fill('M125 92C131 86 141 86 148 92C152 98 153 104 153 108C146 102 134 102 127 107Z', LIT) + FACE_HER +
      line('M132 133C136 137 137.4 141 136.6 145.6', INK, 1.4) + line('M147 113L152 111M147 115.4L152 116.4', INK, 1) + line('M129 116.6C134 119.6 141 119 146 115.6', INK, 1.1) +
      dot(120, 36, 19, '#8f8a86') + fill('M120 17A19 19 0 0 1 120 55C130 46 130 26 120 17Z', '#e9e2d6') + line('M108 28C116 24 126 26 132 34M106 38C116 34 128 38 134 44', INK, 1.3) + line('M96 24L146 46', INK, 4) + line('M96 24L146 46', LIT, 1.8) + dot(95, 23.6, 3.4, LIT) +
      fill('M82 112C70 74 90 50 120 50C150 50 170 74 158 112C156 94 146 82 128 80C124 79 116 79 112 80C94 82 84 94 82 112Z', '#8f8a86') + fill('M120 50C150 50 170 74 158 112C156 94 146 82 128 80Z', '#e9e2d6') +
      line('M126 54C142 60 154 74 158 96M122 60C136 66 150 78 156 98', INK, 1.4) + line('M112 54C98 60 86 74 83 96M116 60C104 66 92 78 86 98', INK, 1.4) + dot(153, 128, 4, LIT) + line('M153 122L153 125', LIT, 1.2),
  },
  /** Collar up, brim down, two eyes. For a name we have no face for. */
  stranger: {
    glow: '#b3ab9a',
    back: smoke('M58 150C44 136 60 122 46 104C34 88 50 74 38 50'),
    figure: fill('M14 264C16 220 36 200 74 190L166 190C204 200 224 220 226 264Z') + HEAD +
      fill('M129 111C135 105.6 143 105.4 150 108.4C144 112.6 135 113.4 129 111Z', LIT) + dot(140, 109.2, 2.6) + fill('M91 108.6C98 105.4 105 106 111 111C105 113.2 97 112.4 91 108.6Z', LIT) + dot(102, 109.6, 2.6) + line('M122 118C124 124 127 128 127 131', DIM, 2) +
      fill('M66 214L70 122C84 132 104 152 117 186L112 264L48 264Z') + line('M70 124C84 134 103 154 116 185L111 262', DIM, 2.2) + line('M69 126L64 206', DIM, 1.8) +
      fill('M174 214L171 118C156 130 136 152 123 186L128 264L192 264Z') + fill('M171 119C156 131 137 153 124 186L140 206L172 200Z', LIT) + line('M165 131C152 143 141 160 134 184', INK, 1.3) + fill('M140 206L172 200L190 216L164 232L150 220Z') + line('M140 206L172 200L190 216L164 232L129 262', LIT, 1.8) +
      line('M178 196C204 204 218 224 222 262', LIT, 2.4) + line('M18 262C20 224 36 206 62 198', DIM, 1.8) +
      `<g transform="translate(0 3)">${tilt(4, FEDORA)}</g>`,
  },
} satisfies Record<string, Portrait>;

type Face = keyof typeof FACES;

/** Cast members by name. A name we don't know gets the stranger. */
export function faceFor(name: string): Face {
  const key = name.toLowerCase();
  return Object.hasOwn(FACES, key) ? (key as Face) : 'stranger';
}

/** Every face with a name to it. */
export const CAST_FACES = Object.keys(FACES).filter((f) => f !== 'stranger') as Face[];

export function glowFor(name: string): string {
  return FACES[faceFor(name)].glow;
}

/** SVG ids are page-wide, so every drawing on the page needs its own. */
let nextId = 0;

export function portraitSvg(face: Face, crop: 'bust' | 'face'): string {
  const { glow, back = '', figure }: Portrait = FACES[face];
  const id = `face${nextId++}`;
  const body = (back + figure).replaceAll('#SMOKE', `#${id}s`);
  const viewBox = crop === 'bust' ? '0 0 240 256' : '38 12 164 164';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" aria-hidden="true">
<defs>
<pattern id="${id}h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx="2.5" cy="2.5" r="1.9" fill="#fff"/></pattern>
<radialGradient id="${id}g" cx=".5" cy=".465" r=".465"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<mask id="${id}m"><rect width="240" height="260" fill="url(#${id}g)"/></mask>
<mask id="${id}d"><rect width="240" height="260" fill="url(#${id}h)"/></mask>
<linearGradient id="${id}s" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${glow}"/><stop offset="1" stop-color="${glow}" stop-opacity="0"/></linearGradient>
</defs>
<g${crop === 'bust' ? ` mask="url(#${id}m)"` : ''}><rect width="240" height="260" fill="${glow}" opacity=".38"/><rect width="240" height="260" fill="${glow}" mask="url(#${id}d)"/></g>
${body}
</svg>`;
}

/**
 * A player's face: the drawing for a gangster, a brass initial for a person.
 * People at the table have faces of their own.
 */
export function createPortrait(player: { name: string; isAI?: true }, crop: 'bust' | 'face'): HTMLElement {
  const el = document.createElement('span');
  el.className = `portrait portrait--${crop}`;
  el.setAttribute('aria-hidden', 'true');
  if (player.isAI) {
    const face = faceFor(player.name);
    el.style.setProperty('--glow', FACES[face].glow);
    const svg = new DOMParser().parseFromString(portraitSvg(face, crop), 'image/svg+xml').documentElement;
    el.appendChild(document.importNode(svg, true));
  } else {
    el.classList.add('portrait--person');
    const initial = document.createElement('span');
    initial.className = 'portrait__initial';
    initial.textContent = [...player.name][0]?.toUpperCase() ?? '?';
    el.appendChild(initial);
  }
  return el;
}
