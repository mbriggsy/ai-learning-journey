// Practice games for Something Ate Gary: the night, the vote, bots that reason over
// every deal that fits what was said, and a monster side that learns which lies work.
// Grown from the December 28 trial program. The rules are docs/rules.md; replay.ts
// checks this file against src/game/engine.ts.
#pragma once
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <string>
#include <vector>
using namespace std;

// Same order as ROLES in src/game/roles.ts.
enum Card { MONSTER, SUPERFAN, PSYCHIC, THIEF, TECH, CHIEF, GUARD, CREW, NR };
static const char* CARD[NR] = {"monster", "superfan", "psychic", "thief", "tech", "chief", "guard", "crew"};
inline bool bad(int r) { return r == MONSTER || r == SUPERFAN; }

struct Rng {
  uint64_t s;
  Rng(uint64_t x = 1) { s = x * 0x9E3779B97F4A7C15ull + 0x1234567; }
  uint64_t n() { s += 0x9E3779B97F4A7C15ull; uint64_t z = s; z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ull; z = (z ^ (z >> 27)) * 0x94D049BB133111EBull; return z ^ (z >> 31); }
  int i(int k) { return (int)((n() >> 32) * (uint64_t)k >> 32); }
  double u() { return (n() >> 11) * (1.0 / 9007199254740992.0); }
};

const int MX = 10, VATS = 3;
struct Mix { int N; int cnt[NR] = {0}; vector<int> cards; };
inline Mix mk(int N, const vector<int>& l) {
  Mix d; d.N = N;
  for (int r : l) { d.cnt[r]++; d.cards.push_back(r); }
  if ((int)d.cards.size() != N + VATS) { fprintf(stderr, "mix size %zu for %d players\n", d.cards.size(), N); exit(1); }
  return d;
}

// ---- the vote. vote[i] < 0 means no vote.
struct Verdict { bool crew = false, monster = false; int nd = 0; bool out[MX]; };
inline Verdict judge(int N, const int* fin, const int* vote) {
  Verdict o; int c[MX] = {0}, m = 0;
  for (int i = 0; i < N; i++) if (vote[i] >= 0) c[vote[i]]++;
  for (int i = 0; i < N; i++) m = max(m, c[i]);
  bool any = false, monsterOut = false, fan = false, otherOut = false;
  for (int i = 0; i < N; i++) {
    o.out[i] = m >= 2 && c[i] == m;
    any |= fin[i] == MONSTER; fan |= fin[i] == SUPERFAN;
    if (o.out[i]) { o.nd++; monsterOut |= fin[i] == MONSTER; otherOut |= fin[i] != SUPERFAN; }
  }
  if (any) { o.crew = monsterOut; o.monster = !monsterOut; }
  else { o.crew = !otherOut; o.monster = fan && otherOut; }  // nobody out, or only the Superfan out: crew win
  return o;
}

// What a player says: card c, targets a and b, results x and y.
// Psychic: b < 0 means "looked at player a"; b >= 0 means "looked at vats a and b".
struct Claim { int8_t c = -1, a = -1, b = -1, x = -1, y = -1; };

// ---- how liars lie. An arm is one kind of lie; arms 0..NR-1 mean "claim that card".
enum { ACCUSE = NR, FAKE_VATS, SAY_SAW, NA };  // Psychic who saw a Monster; Psychic who saw two vats; the card seen in the vat
// Lies are learned apart for: a Monster with company, a Monster alone (who looked at a vat),
// a Superfan who sees Monsters, a Superfan who sees none (and so needs a crew member out).
enum { PACK, LONE, FAN, FAN_ALONE, NK };
struct Policy { double mix[NK][NA]; double herd = 1, psychicVats = 0.3; };
struct Opt { double noise = 0; bool confess = true; int forceKind = -1, forceArm = -1; };
struct Hyp { double w, lone; int8_t orig[MX], fin[MX], vat[VATS]; uint16_t W; bool none, fanless; };
struct Result {
  Verdict v; int N, fin[MX], orig[MX], vat0[VATS], vat1[VATS], arm[MX], kind[MX], vote[MX];
  Claim truth[MX], cl[MX]; bool conf[MX]; bool monsterAtTable, quiet;
};

struct Game {
  const Mix& D; const Policy& P; Rng& g; Opt o; int N;
  int order[MX], posn[MX]; Claim cl[MX]; bool conf[MX];
  int kinds[NR], nk = 0;
  double disc[MX][NR], base[MX][NK][2];
  int loneVat = -1, loneSaw = -1;
  vector<Hyp> H;
  Game(const Mix& d, const Policy& p, Rng& r, Opt op) : D(d), P(p), g(r), o(op), N(d.N) {
    for (int r2 = 0; r2 < NR; r2++) if (D.cnt[r2] && !bad(r2)) kinds[nk++] = r2;
  }

  // A liar claiming `role` must name a harmless card for player t: what t already said, else any
  // crew card but the liar's own claim (every such card is in the mix once).
  bool copies(int me, int t, int role) { return posn[t] < posn[me] && cl[t].c != role; }
  int pool(int role) { int n = 0; for (int k = 0; k < nk; k++) n += kinds[k] != role; return n; }
  double fakeP(int me, int t, int role, int x) {
    if (bad(x)) return 0;
    if (copies(me, t, role)) return cl[t].c == x;
    return x == role ? 0 : 1.0 / pool(role);
  }
  int fakeDraw(int me, int t, int role) {
    if (copies(me, t, role)) return cl[t].c;
    int x; do x = kinds[g.i(nk)]; while (x == role); return x;
  }

  // The night, in the order of docs/rules.md. gen: fill in what each acting player learned.
  // Otherwise: false if the claims can't all be true of this deal. `act` marks who tells the truth.
  bool night(const int8_t* orig, const int8_t* vat0, const bool* act, bool gen, int8_t* s, int8_t* c, double& lik) {
    int at[NR]; for (int& x : at) x = -1;
    for (int i = 0; i < N; i++) { s[i] = orig[i]; if (act[i]) at[orig[i]] = i; }
    for (int k = 0; k < VATS; k++) c[k] = vat0[k];
    int p;
    // Monsters and Superfan only look; a lone Monster's look is handled where lies are.
    if ((p = at[PSYCHIC]) >= 0) {
      Claim& q = cl[p];
      if (q.b < 0) { if (gen) q.x = s[q.a]; else if (q.x != s[q.a]) return false; lik *= (1 - P.psychicVats) / (N - 1); }
      else { if (gen) { q.x = c[q.a]; q.y = c[q.b]; } else if (q.x != c[q.a] || q.y != c[q.b]) return false; lik *= P.psychicVats / 3; }
    }
    if ((p = at[THIEF]) >= 0) {
      Claim& q = cl[p]; swap(s[p], s[q.a]);
      if (gen) q.x = s[p];  // the true card; a lie, if any, is made when speaking
      else if (!bad(s[p])) { if (q.x != s[p]) return false; }
      else lik *= fakeP(p, q.a, THIEF, q.x);
      lik *= 1.0 / (N - 1);
    }
    if ((p = at[TECH]) >= 0) swap(s[cl[p].a], s[cl[p].b]);
    if ((p = at[CHIEF]) >= 0) swap(s[p], c[cl[p].a]);
    if ((p = at[GUARD]) >= 0) {
      if (gen) cl[p].x = s[p];
      else if (cl[p].x != (bad(s[p]) ? (int)GUARD : s[p])) return false;
    }
    return lik > 0;
  }
  int other(int me, int not2 = -1) { int t; do t = g.i(N); while (t == me || t == not2); return t; }
  void pick(int me, Claim& c, bool vats) {
    switch (c.c) {
      case PSYCHIC: if (vats) { int skip = g.i(3); c.a = skip == 0; c.b = skip == 2 ? 1 : 2; } else { c.a = other(me); c.b = -1; } break;
      case THIEF: c.a = other(me); break;
      case CHIEF: c.a = g.i(VATS); break;
      case TECH: c.a = other(me); c.b = other(me, c.a); if (c.a > c.b) swap(c.a, c.b); break;
      default: break;
    }
  }

  // ---- how likely a lie is
  static int cardOf(int arm) { return arm >= NR ? (int)PSYCHIC : arm; }
  int accusable(int me, uint16_t W) { return N - 1 - __builtin_popcount(W & ~(1u << me)); }  // never a real Monster
  void setDisc(int me) {  // claiming a card already fully claimed is a tenth as likely
    for (int r = 0; r < NR; r++) {
      int used = 0; for (int j = 0; j < N; j++) if (posn[j] < posn[me] && cl[j].c == r) used++;
      disc[me][r] = !D.cnt[r] || bad(r) ? 0 : used >= D.cnt[r] ? 0.1 : 1;
    }
    for (int k = 0; k < NK; k++) {
      double t = 0; for (int a = 0; a <= FAKE_VATS; a++) if (a != ACCUSE) t += P.mix[k][a] * disc[me][cardOf(a)];
      base[me][k][0] = t; base[me][k][1] = t + P.mix[k][ACCUSE] * disc[me][PSYCHIC];
    }
  }
  double armW(int k, int a, int me, uint16_t W, int saw) {
    if (a == SAY_SAW) return k == LONE && !bad(saw) ? P.mix[k][a] * disc[me][saw] : 0;
    if (a == ACCUSE && accusable(me, W) <= 0) return 0;
    if (a == FAKE_VATS && k == LONE && saw == PSYCHIC) return 0;  // would name the Psychic card while claiming it
    return P.mix[k][a] * disc[me][cardOf(a)];
  }
  double norm(int k, int me, uint16_t W, int saw) {
    double t = base[me][k][accusable(me, W) > 0];
    if (k == LONE) { if (saw == PSYCHIC) t -= P.mix[k][FAKE_VATS] * disc[me][PSYCHIC]; t += armW(k, SAY_SAW, me, W, saw); }
    return t;
  }
  double lieP(int k, int me, const Claim& c, uint16_t W, int sawVat, int saw) {
    int a = c.c != PSYCHIC ? c.c : c.b >= 0 ? (int)FAKE_VATS : c.x == MONSTER ? (int)ACCUSE : (int)PSYCHIC;
    double d = 1, w = armW(k, a, me, W, saw);
    if (a == ACCUSE) { if (W >> c.a & 1) return 0; d = 1.0 / max(1, accusable(me, W)); }
    else if (a == FAKE_VATS) {
      if (c.x == PSYCHIC || c.y == PSYCHIC) return 0;
      if (k == LONE) {  // names the vat it really saw, and makes up the other
        int seen, made; if (c.a == sawVat) { seen = c.x; made = c.y; } else if (c.b == sawVat) { seen = c.y; made = c.x; } else return 0;
        if (seen != saw) return 0;
        d = 0.5 * (D.cnt[made] - (made == saw)) / (N + 1);
      } else d = 1.0 / 3 * D.cnt[c.x] / (N + 2) * (D.cnt[c.y] - (c.x == c.y)) / (N + 1);
    }
    else if (a == PSYCHIC || a == THIEF) d = 1.0 / (N - 1) * fakeP(me, c.a, a, c.x);
    else if (a == GUARD) d = c.x == GUARD;  // liars only claim an unmoved Guard card
    if (a < NR && k == LONE && c.c == saw) w += armW(k, SAY_SAW, me, W, saw);
    return w <= 0 || d <= 0 ? 0 : w * d / norm(k, me, W, saw);
  }
  int lie(int k, int me, Claim& c, uint16_t W, int sawVat, int saw) {
    double w[NA], t = 0; int arm = -1;
    for (int a = 0; a < NA; a++) { w[a] = armW(k, a, me, W, saw); t += w[a]; }
    if (o.forceKind == k && w[o.forceArm] > 0) arm = o.forceArm;
    else { double u = g.u() * t; for (int a = 0; a < NA; a++) { if (w[a] <= 0) continue; arm = a; u -= w[a]; if (u < 0) break; } }
    c = Claim(); c.c = arm == SAY_SAW ? saw : cardOf(arm);
    pick(me, c, arm == FAKE_VATS);
    if (arm == FAKE_VATS) {
      auto draw = [&](int gone) { int left[NR], n = 0; for (int r = 0; r < NR; r++) { left[r] = r == PSYCHIC ? 0 : D.cnt[r] - (r == gone); n += left[r]; } int u = g.i(n), r = 0; while (u >= left[r]) u -= left[r++]; return r; };
      if (k == LONE) { int v = (sawVat + 1 + g.i(2)) % 3, made = draw(saw); c.a = min(v, sawVat); c.b = max(v, sawVat); c.x = c.a == sawVat ? saw : made; c.y = c.b == sawVat ? saw : made; }
      else { c.x = draw(-1); c.y = draw(c.x); }
    }
    else if (arm == ACCUSE) { while (W >> c.a & 1) c.a = other(me); c.x = MONSTER; }
    else if (c.c == PSYCHIC || c.c == THIEF) c.x = fakeDraw(me, c.a, c.c);
    else if (c.c == GUARD) c.x = GUARD;
    return arm;
  }

  // ---- every deal that fits what was said, with its weight
  int left[NR]; int8_t cur[MX]; bool tr[MX];
  void build() { H.clear(); for (int r = 0; r < NR; r++) left[r] = D.cnt[r]; for (int i = 0; i < N; i++) setDisc(i); spread(0); }
  void spread(int i) {
    if (i == N) { leaf(); return; }
    auto put = [&](int r, bool truth) { if (left[r] <= 0) return; left[r]--; cur[i] = r; tr[i] = truth; spread(i + 1); left[r]++; };
    if (!conf[i]) { put(cl[i].c, true); put(SUPERFAN, false); }
    put(MONSTER, false);
  }
  void leaf() {
    uint16_t W = 0; int nm = 0, lone = -1; double w = 1;
    for (int i = 0; i < N; i++) if (cur[i] == MONSTER) { W |= 1u << i; nm++; lone = i; }
    if (nm != 1) lone = -1;
    for (int i = 0; i < N; i++) if (!tr[i] && i != lone) { w *= lieP(cur[i] == MONSTER ? PACK : W ? FAN : FAN_ALONE, i, cl[i], W, -1, -1); if (w <= 0) return; }
    int8_t v[VATS]; int n = 0; for (int r = 0; r < NR; r++) for (int j = 0; j < left[r]; j++) v[n++] = r;
    do {
      Hyp h; h.lone = 1;
      if (lone >= 0) { h.lone = 0; for (int k = 0; k < VATS; k++) h.lone += lieP(LONE, lone, cl[lone], W, k, v[k]) / VATS; if (h.lone <= 0) continue; }
      h.w = w * h.lone; int8_t end[VATS];
      if (!night(cur, v, tr, false, h.fin, end, h.w)) continue;
      memcpy(h.orig, cur, MX); memcpy(h.vat, v, VATS); h.W = W; h.none = h.fanless = true;
      for (int i = 0; i < N; i++) { if (h.fin[i] == MONSTER) h.none = false; if (h.fin[i] == SUPERFAN) h.fanless = false; }
      H.push_back(h);
    } while (next_permutation(v, v + VATS));
  }
  // What a player (or the whole table, me < 0) should believe.
  // hit[j]: voting j out wins for the crew: j is a Monster, or there is no Monster and j is the Superfan.
  // quiet: throwing nobody out wins. A Superfan with no Monster to protect breaks a quiet vote,
  // so that needs no Monster AND no Superfan at the table.
  struct Post { double tot = 0, monster[MX] = {0}, hit[MX] = {0}, none = 0, quiet = 0, selfBad = 0; };
  Post post(int me, const int8_t* orig, uint16_t W, const Claim* truth) {
    Post q; int r = me < 0 ? -1 : orig[me];
    bool lone = r == MONSTER && W == (1u << me);
    for (auto& h : H) {
      double w = h.w;
      if (me >= 0) {
        if (h.orig[me] != r) continue;
        if (bad(r) && h.W != W) continue;
        if (r == THIEF && h.orig[truth[me].a] != truth[me].x) continue;
        if (r == GUARD && h.fin[me] != truth[me].x) continue;
        if (lone) { if (h.vat[loneVat] != loneSaw) continue; w /= h.lone; }  // its own lie tells it nothing
      }
      q.tot += w; if (h.none) q.none += w; if (h.none && h.fanless) q.quiet += w;
      for (int j = 0; j < N; j++) { if (h.fin[j] == MONSTER) { q.monster[j] += w; q.hit[j] += w; } else if (h.none && h.fin[j] == SUPERFAN) q.hit[j] += w; }
      if (me >= 0 && bad(h.fin[me])) q.selfBad += w;
    }
    if (q.tot > 0) { for (int j = 0; j < N; j++) { q.monster[j] /= q.tot; q.hit[j] /= q.tot; } q.none /= q.tot; q.quiet /= q.tot; q.selfBad /= q.tot; }
    return q;
  }
  double gum() { return o.noise > 0 ? -o.noise * log(-log(g.u() + 1e-12) + 1e-12) : 0; }

  Result play() {
    int cards[MX + VATS]; for (int i = 0; i < N + VATS; i++) cards[i] = D.cards[i];
    for (int i = N + VATS - 1; i > 0; i--) swap(cards[i], cards[g.i(i + 1)]);
    return playDeal(cards);
  }
  Result playDeal(const int* cards) {
    Result R; R.N = N; int8_t orig[MX], vat[VATS], fin[MX], end[VATS]; bool act[MX]; uint16_t W = 0; double dum = 1;
    for (int i = 0; i < N; i++) { orig[i] = cards[i]; order[i] = i; if (orig[i] == MONSTER) W |= 1u << i; }
    for (int k = 0; k < VATS; k++) vat[k] = cards[N + k];
    for (int i = N - 1; i > 0; i--) swap(order[i], order[g.i(i + 1)]);
    for (int i = 0; i < N; i++) posn[order[i]] = i;
    // the night
    loneVat = loneSaw = -1;
    for (int i = 0; i < N; i++) {
      conf[i] = false; cl[i] = Claim(); cl[i].c = orig[i]; act[i] = !bad(orig[i]);
      if (act[i]) pick(i, cl[i], orig[i] == PSYCHIC && g.u() < P.psychicVats);
      if (W == (1u << i)) { loneVat = g.i(VATS); loneSaw = vat[loneVat]; cl[i].a = loneVat; cl[i].x = loneSaw; }
    }
    night(orig, vat, act, true, fin, end, dum);
    Claim* truth = R.truth; for (int i = 0; i < N; i++) truth[i] = cl[i];
    // the talk: everyone claims once, in a random order. Crew tell the truth.
    for (int q = 0; q < N; q++) {
      int i = order[q], r = orig[i]; R.arm[i] = R.kind[i] = -1; setDisc(i);
      if (bad(r)) { int k = r == MONSTER ? (loneVat >= 0 ? LONE : PACK) : W ? FAN : FAN_ALONE; R.kind[i] = k; R.arm[i] = lie(k, i, cl[i], W, loneVat, loneSaw); }
      else if (r == THIEF && bad(truth[i].x)) cl[i].x = fakeDraw(i, cl[i].a, THIEF);
      else if (r == GUARD && bad(truth[i].x)) cl[i].x = GUARD;
    }
    build();
    // second round: anyone dealt a Monster who now thinks it was swapped away says so
    if (o.confess) {
      bool any = false, nc[MX] = {0};
      for (int i = 0; i < N; i++) if (orig[i] == MONSTER) { Post q = post(i, orig, W, truth); if (q.tot > 0 && q.selfBad < 0.5) nc[i] = any = true; }
      if (any) { for (int i = 0; i < N; i++) conf[i] = nc[i]; build(); }
    }
    // the vote
    Post pub = post(-1, orig, W, truth); double top = 0; for (int j = 0; j < N; j++) top = max(top, pub.hit[j]);
    bool quiet = pub.quiet >= top; int vote[MX];
    for (int i = 0; i < N; i++) {
      Post q = post(i, orig, W, truth); if (q.tot <= 0) q = pub;
      int next = (i + 1) % N, best = next; double bs = -1e9;
      if (q.selfBad > 0.5) {
        if (quiet) best = q.none > 0.5 ? (i + 2) % N : next;  // no Monster to protect: break the quiet vote. Otherwise join it.
        else for (int j = 0; j < N; j++) if (j != i) { double s = pub.hit[j] + 1e-6 * j; if (q.none <= 0.5) s -= 3 * (q.monster[j] > 0.5) + 0.5 * q.monster[j]; if (s > bs) { bs = s; best = j; } }
      } else {
        double h = P.herd, cs = (q.quiet + h * pub.quiet) / (1 + h) + gum();
        for (int j = 0; j < N; j++) if (j != i) { double s = (q.hit[j] + h * pub.hit[j]) / (1 + h) + 1e-6 * j + gum(); if (s > bs) { bs = s; best = j; } }
        if (cs >= bs) best = next;  // everyone votes for the next seat, so nobody has two votes
      }
      vote[i] = best;
    }
    for (int i = 0; i < N; i++) { R.fin[i] = fin[i]; R.orig[i] = orig[i]; R.cl[i] = cl[i]; R.conf[i] = conf[i]; R.vote[i] = vote[i]; }
    for (int k = 0; k < VATS; k++) { R.vat0[k] = vat[k]; R.vat1[k] = end[k]; }
    R.v = judge(N, R.fin, vote); R.quiet = quiet;
    R.monsterAtTable = false; for (int i = 0; i < N; i++) R.monsterAtTable |= fin[i] == MONSTER;
    return R;
  }
};

inline Policy uniform(const Mix& D) {
  Policy p; memset(p.mix, 0, sizeof p.mix);
  for (int k = 0; k < NK; k++) for (int a = 0; a < NA; a++) {
    if (a == SAY_SAW ? k == LONE : D.cnt[Game::cardOf(a)] && !bad(Game::cardOf(a))) p.mix[k][a] = 1;
  }
  return p;
}
struct Stat { double n = 0, crew = 0, monster = 0, nobody = 0, noMonster = 0, noMonsterCrew = 0, out = 0; };
inline Stat measure(const Mix& D, const Policy& P, long n, uint64_t seed, Opt o = Opt()) {
  Rng g(seed); Stat s; Game G(D, P, g, o);
  for (long i = 0; i < n; i++) {
    Result r = G.play(); s.n++; s.crew += r.v.crew; s.monster += r.v.monster; s.nobody += !r.v.crew && !r.v.monster; s.out += r.v.nd;
    if (!r.monsterAtTable) { s.noMonster++; s.noMonsterCrew += r.v.crew; }
  }
  return s;
}

// Self-play. The monster side shifts weight to the lies that win; the crew always know the current
// habits of liars, and tune how far to follow the table and how often the Psychic checks vats.
inline Policy train(const Mix& D, int iters, int batch, uint64_t seed, double* gain = nullptr) {
  Policy P = uniform(D); double lw[NK][NA] = {{0}}; bool on[NK][NA]; int non[NK] = {0}; Opt o;
  for (int k = 0; k < NK; k++) { for (int a = 0; a < NA; a++) { on[k][a] = P.mix[k][a] > 0; non[k] += on[k][a]; } for (double& x : P.mix[k]) x /= non[k]; }
  Policy avg = P; for (auto& r : avg.mix) for (double& x : r) x = 0;
  double aw = 0, ah = 0, as = 0; Rng g(seed);
  double hs[4] = {0.3, 1, 3, 10}, hv[4] = {0}, ss[4] = {0.05, 0.3, 0.6, 0.9}, sv[4] = {0};
  auto smp = [&](double* v) { double w[4], t = 0; for (int i = 0; i < 4; i++) t += w[i] = exp(v[i]); double u = g.u() * t; for (int i = 0; i < 4; i++) { u -= w[i]; if (u < 0) return i; } return 3; };
  auto mean = [&](double* v, double* x) { double t = 0, m = 0; for (int i = 0; i < 4; i++) { double w = exp(v[i]); t += w; m += w * x[i]; } return m / t; };
  for (int it = 0; it < iters; it++) {
    double sum[NK][NA] = {{0}}, cn[NK][NA] = {{0}}, hu[4] = {0}, hc[4] = {0}, su[4] = {0}, sc[4] = {0}; Policy Q = P;
    for (int b = 0; b < batch; b++) {
      int hi = smp(hv), si = smp(sv); if (g.u() < .1) hi = g.i(4); if (g.u() < .1) si = g.i(4);
      Q.herd = hs[hi]; Q.psychicVats = ss[si]; Game G(D, Q, g, o); Result r = G.play();
      hu[hi] += r.v.crew; hc[hi]++;
      for (int i = 0; i < D.N; i++) if (r.orig[i] == PSYCHIC) { su[si] += r.v.crew; sc[si]++; }
      for (int i = 0; i < D.N; i++) if (r.kind[i] >= 0) { sum[r.kind[i]][r.arm[i]] += r.v.monster; cn[r.kind[i]][r.arm[i]]++; }
    }
    double eta = 4.0 / sqrt(1 + it * 0.15);
    for (int k = 0; k < NK; k++) {
      double T = 0, C = 0, mx = -1e9, t = 0; for (int a = 0; a < NA; a++) { T += sum[k][a]; C += cn[k][a]; } if (C < 20) continue; double m = T / C;
      for (int a = 0; a < NA; a++) if (on[k][a]) { if (cn[k][a] > 0) lw[k][a] += eta * ((sum[k][a] + 5 * m) / (cn[k][a] + 5) - m); mx = max(mx, lw[k][a]); }
      for (int a = 0; a < NA; a++) if (on[k][a]) { lw[k][a] = max(lw[k][a] - mx, -5.0); t += P.mix[k][a] = exp(lw[k][a]); }
      for (int a = 0; a < NA; a++) if (on[k][a]) P.mix[k][a] = 0.98 * P.mix[k][a] / t + 0.02 / non[k];
    }
    double mh = 0, mc = 0, ms = 0, mcs = 0; for (int i = 0; i < 4; i++) { mh += hu[i]; mc += hc[i]; ms += su[i]; mcs += sc[i]; } mh /= mc; if (mcs > 0) ms /= mcs;
    for (int i = 0; i < 4; i++) { hv[i] += eta * ((hu[i] + 5 * mh) / (hc[i] + 5) - mh); if (mcs > 0) sv[i] += eta * ((su[i] + 5 * ms) / (sc[i] + 5) - ms); }
    if (it >= iters / 3) { aw++; for (int k = 0; k < NK; k++) for (int a = 0; a < NA; a++) avg.mix[k][a] += P.mix[k][a]; ah += mean(hv, hs); as += mean(sv, ss); }
  }
  for (auto& r : avg.mix) for (double& x : r) x /= aw;
  avg.herd = ah / aw; avg.psychicVats = as / aw;
  if (gain) {  // the most the monster side gains by one kind of liar always telling one lie
    double b0 = measure(D, avg, 6000, seed + 77).monster / 6000; *gain = 0;
    for (int k = 0; k < NK; k++) for (int a = 0; a < NA; a++) if (on[k][a]) { Opt q; q.forceKind = k; q.forceArm = a; *gain = max(*gain, measure(D, avg, 6000, seed + 77, q).monster / 6000 - b0); }
  }
  return avg;
}
