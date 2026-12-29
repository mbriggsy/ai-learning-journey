// Hand-worked cases for gary.hpp, and checks that the bots' beliefs match what really happens.
#include "gary.hpp"
int fails = 0, tot = 0;
void ck(const string& n, bool b) { tot++; fails += !b; printf("%s %s\n", b ? "ok  " : "FAIL", n.c_str()); }
Verdict V(vector<int> f, vector<int> v) { return judge(f.size(), f.data(), v.data()); }
int main() {
  Verdict o;
  o = V({MONSTER, PSYCHIC, CREW}, {1, 2, 0}); ck("one vote each, Monster at the table: monster side wins", !o.nd && o.monster && !o.crew);
  o = V({THIEF, PSYCHIC, CREW}, {1, 2, 0}); ck("nobody out, no Monster: crew win", !o.nd && o.crew && !o.monster);
  o = V({SUPERFAN, PSYCHIC, CREW}, {1, 2, 0}); ck("nobody out, no Monster, Superfan there: crew win", o.crew && !o.monster);
  o = V({THIEF, PSYCHIC, CREW}, {1, 0, 0}); ck("no Monster, no Superfan, crew out: nobody wins", o.nd == 1 && !o.crew && !o.monster);
  o = V({SUPERFAN, PSYCHIC, CREW}, {1, 0, 1}); ck("no Monster, crew out, Superfan there: Superfan wins", o.monster && !o.crew);
  // changed rule 1. Votes: 0 -> 1, 1 -> 0, 2 -> 0. Superfan has two and goes alone.
  o = V({SUPERFAN, PSYCHIC, CREW}, {1, 0, 0}); ck("no Monster, only the Superfan out: crew win", o.nd == 1 && o.crew && !o.monster);
  o = V({SUPERFAN, PSYCHIC, CREW, GUARD}, {1, 0, 0, 1}); ck("no Monster, Superfan and crew tie and go: Superfan wins", o.nd == 2 && o.monster && !o.crew);
  o = V({SUPERFAN, MONSTER, CREW, CREW}, {2, 0, 0, 0}); ck("Superfan out, Monster safe: monster side wins", o.monster && !o.crew);
  o = V({MONSTER, PSYCHIC, CREW, CREW}, {1, 0, 0, 1}); ck("Monster and crew tie and go: crew win", o.nd == 2 && o.crew && !o.monster);
  o = V({MONSTER, PSYCHIC, CREW, CREW}, {-1, 0, -1, -1}); ck("one vote in all: nobody goes, Monster wins", !o.nd && o.monster);

  // The night. Seats: 0 monster, 1 thief, 2 tech, 3 chief, 4 guard. Vats: psychic, crew, monster.
  Mix D = mk(5, {MONSTER, THIEF, TECH, CHIEF, GUARD, PSYCHIC, CREW, MONSTER}); Policy P = uniform(D); Rng g(1); Game G(D, P, g, Opt());
  int8_t in[MX] = {MONSTER, THIEF, TECH, CHIEF, GUARD}, v[3] = {PSYCHIC, CREW, MONSTER}, f[MX], e[3]; bool act[MX] = {0, 1, 1, 1, 1}; double l = 1;
  for (int i = 0; i < 5; i++) { G.cl[i] = Claim(); G.cl[i].c = in[i]; G.posn[i] = i; }
  G.cl[1].a = 0; G.cl[2].a = 1; G.cl[2].b = 4; G.cl[3].a = 2;
  G.night(in, v, act, true, f, e, l);
  ck("thief took the Monster and saw it", G.cl[1].x == MONSTER);
  ck("swap on a swap: the Monster card moves on to the guard", f[0] == THIEF && f[1] == GUARD && f[2] == TECH && f[3] == MONSTER && f[4] == MONSTER && e[2] == CHIEF);
  ck("guard sees the final card", G.cl[4].x == MONSTER);
  G.cl[1].a = 3; G.cl[2].a = 0; G.cl[2].b = 3; G.cl[3].a = 0; l = 1; G.night(in, v, act, true, f, e, l);
  ck("chief swaps the card now in front of them", f[0] == THIEF && f[1] == CHIEF && f[3] == PSYCHIC && e[0] == MONSTER && f[4] == GUARD);

  // changed rule 2. Seat 0 is the only Monster; the vats hold psychic, crew, chief.
  { Mix E = mk(3, {MONSTER, THIEF, CREW, PSYCHIC, CREW, CHIEF}); Policy Q = uniform(E); Rng r(3); Game K(E, Q, r, Opt());
    int deal[6] = {MONSTER, THIEF, CREW, PSYCHIC, CREW, CHIEF}; bool saw = true, knows = true, sure = true; int seen[3] = {0}, said = 0; int8_t orig[MX] = {MONSTER, THIEF, CREW};
    for (int i = 0; i < 3000; i++) {
      Result x = K.playDeal(deal); int k = K.loneVat; seen[k]++;
      saw &= x.truth[0].a == k && x.truth[0].x == deal[3 + k];
      auto q = K.post(0, orig, 1, x.truth); double p = 0, t = 0;
      for (auto& h : K.H) if (h.orig[0] == MONSTER && h.W == 1) { if (h.vat[k] == deal[3 + k]) p++; t++; }
      sure &= q.tot > 0 && p > 0; knows &= x.kind[0] == LONE && x.kind[1] < 0; said += x.arm[0] == SAY_SAW && x.cl[0].c == deal[3 + k];
    }
    ck("a lone Monster looks at one vat and sees the card in it", saw && knows && seen[0] > 800 && seen[1] > 800 && seen[2] > 800);
    ck("it can still place itself, and uses what it saw as its lie", sure && said > 100);
    // Only the Thief can take a card here. Having seen the Thief in a vat, the Monster is certain it kept its own card.
    Mix F = mk(3, {MONSTER, CREW, CREW, THIEF, CREW, PSYCHIC}); Policy Y = uniform(F); Game M(F, Y, r, Opt()); int d3[6] = {MONSTER, CREW, CREW, THIEF, CREW, PSYCHIC}; int8_t o3[MX] = {MONSTER, CREW, CREW};
    bool sureThief = true, doubt = false;
    // deal where a Thief could still be believed: look at the belief before the vote, for a table that claims Thief
    for (int i = 0; i < 4000; i++) { Result x = M.playDeal(d3); M.cl[1] = Claim(); M.cl[1].c = THIEF; M.cl[1].a = 0; M.cl[1].x = CREW; M.build(); auto q = M.post(0, o3, 1, x.truth); if (q.tot <= 0) continue; if (M.loneVat == 0) sureThief &= q.selfBad > 0.999999; else doubt |= q.selfBad < 0.9; }
    ck("having seen the Thief in a vat, it knows nobody took its card; otherwise it may doubt", sureThief && doubt);
    Mix two = mk(3, {MONSTER, MONSTER, CREW, PSYCHIC, CREW, CHIEF}); Policy Z = uniform(two); Game L(two, Z, r, Opt()); int d2[6] = {MONSTER, MONSTER, CREW, PSYCHIC, CREW, CHIEF}; bool none = true;
    for (int i = 0; i < 500; i++) { Result x = L.playDeal(d2); none &= L.loneVat < 0 && x.kind[0] == PACK && x.kind[1] == PACK; } ck("two Monsters: nobody looks at a vat", none); }

  // Beliefs: when the bots say 30%, it should happen 30% of the time. With real, learned lies.
  vector<pair<int, vector<int>>> T = {{3, {MONSTER, MONSTER, MONSTER, SUPERFAN, THIEF, PSYCHIC}}, {4, {MONSTER, SUPERFAN, PSYCHIC, THIEF, TECH, CHIEF, GUARD}}, {5, {MONSTER, MONSTER, SUPERFAN, PSYCHIC, THIEF, TECH, CHIEF, CREW}}, {6, {MONSTER, SUPERFAN, PSYCHIC, CHIEF, GUARD, CREW, CREW, CREW, TECH}}};
  for (auto& t : T) for (int learned = 0; learned < 2; learned++) {
    Mix E = mk(t.first, t.second); Policy Q = learned ? train(E, 30, 200, 8) : uniform(E); Rng r(5); Opt oo; oo.confess = false; long miss = 0;
    double b[4][10][3] = {{{0}}}; auto add = [&](int w, double p, bool hit) { int k = min(9, (int)(p * 10)); b[w][k][0]++; b[w][k][1] += p; b[w][k][2] += hit; };
    for (int i = 0; i < 30000; i++) {
      Game K(E, Q, r, oo); Result x = K.play(); int8_t orig[MX]; uint16_t W = 0; bool found = false, none = !x.monsterAtTable, fan = false;
      for (int j = 0; j < E.N; j++) { orig[j] = x.orig[j]; if (orig[j] == MONSTER) W |= 1u << j; fan |= x.fin[j] == SUPERFAN; }
      for (auto& h : K.H) { bool s = true; for (int j = 0; j < E.N; j++) s &= h.orig[j] == x.orig[j] && h.fin[j] == x.fin[j]; found |= s; }
      miss += !found; auto pub = K.post(-1, orig, W, x.truth); add(0, pub.quiet, none && !fan);
      for (int j = 0; j < E.N; j++) {
        add(1, pub.hit[j], x.fin[j] == MONSTER || (none && x.fin[j] == SUPERFAN)); auto q = K.post(j, orig, W, x.truth);
        if (bad(orig[j])) add(2, q.selfBad, bad(x.fin[j])); else add(3, q.hit[(j + 1) % E.N], x.fin[(j + 1) % E.N] == MONSTER || (none && x.fin[(j + 1) % E.N] == SUPERFAN));
      }
    }
    double worst = 0; for (auto& w : b) for (auto& k : w) if (k[0] > 1500) worst = max(worst, fabs(k[1] - k[2]) / k[0]);
    char s[120]; snprintf(s, 120, "%d players, %s lies: the truth is never ruled out (%ld), beliefs within 0.03 (worst %.3f)", E.N, learned ? "learned" : "random", miss, worst); ck(s, miss == 0 && worst < 0.03);
  }
  for (int N : {3, 5, 7, 8, 9, 10}) { vector<int> c = {MONSTER, MONSTER, SUPERFAN, PSYCHIC, THIEF, TECH, CHIEF, GUARD, CREW, CREW, CREW, CREW, MONSTER}; c.resize(N + 3); Mix E = mk(N, c); auto t = chrono::steady_clock::now(); measure(E, uniform(E), 1000, 3); printf("%d players: %.0f us a game\n", N, chrono::duration<double>(chrono::steady_clock::now() - t).count() / 1000 * 1e6); }
  printf("%d/%d passed\n", tot - fails, tot); return fails > 0;
}
