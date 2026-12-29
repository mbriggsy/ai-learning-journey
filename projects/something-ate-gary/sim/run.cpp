// run replay COUNT        games as JSON lines, for replay.ts
// run search N [threads] [most Regular Crew]  every mix for N players: a quick look at all, then a fresh and longer one at the best
// run habits N card card ...   how the bots behave with one mix, in numbers
// run show N SEED COUNT card card ...   prints games in words, to see how silly the bots are
#include "gary.hpp"
#include <atomic>
#include <mutex>
#include <thread>
typedef vector<int> VI;
mutex mu;
template <class F> void par(int n, int threads, F f) { atomic<int> k{0}; vector<thread> t; for (int i = 0; i < threads; i++) t.emplace_back([&] { int j; while ((j = k++) < n) f(j); }); for (auto& x : t) x.join(); }

// One to three Monsters, up to four Regular Crew (five at ten players), every other card once at most.
vector<VI> allMixes(int N, int maxCrew = 0) {
  vector<VI> all; if (!maxCrew) maxCrew = N == 10 ? 5 : 4;
  for (int m = 1; m <= 3; m++) for (int c = 0; c <= maxCrew; c++) for (int b = 0; b < 64; b++) {
    if (m + c + __builtin_popcount(b) != N + VATS) continue;
    VI d(m, MONSTER); for (int i = 0; i < 6; i++) if (b >> i & 1) d.push_back(SUPERFAN + i);
    d.insert(d.end(), c, CREW); all.push_back(d);
  }
  return all;
}
string names(const VI& c) { string s; for (int r : c) s += string(s.empty() ? "" : ",") + "\"" + CARD[r] + "\""; return s; }
template <class T> string nums(const T* a, int n) { string s = "["; for (int i = 0; i < n; i++) s += (i ? "," : "") + to_string((int)a[i]); return s + "]"; }

string js(const Stat& s) { char b[200]; snprintf(b, 200, "{\"crew\":%.4f,\"monster\":%.4f,\"nobody\":%.4f,\"noMonster\":%.4f,\"games\":%.0f}", s.crew / s.n, s.monster / s.n, s.nobody / s.n, s.noMonster / s.n, s.n); return b; }
string lies(const Policy& P, const Mix& D) {
  const char* kn[NK] = {"pack", "lone", "fan", "fanAlone"}; string s = "{";
  for (int k = 0; k < NK; k++) { if (k == PACK ? D.cnt[MONSTER] < 2 : k >= FAN ? !D.cnt[SUPERFAN] : false) continue;
    s += string(s.size() > 1 ? "," : "") + "\"" + kn[k] + "\":{"; bool first = true;
    for (int a = 0; a < NA; a++) if (P.mix[k][a] > 0.04) { char b[80]; snprintf(b, 80, "%s\"%s\":%.2f", first ? "" : ",", a == ACCUSE ? "psychicAccusing" : a == FAKE_VATS ? "psychicVats" : a == SAY_SAW ? "cardItSaw" : CARD[a], P.mix[k][a]); s += b; first = false; }
    s += "}"; }
  char b[80]; snprintf(b, 80, ",\"followTable\":%.2f,\"psychicVats\":%.2f}", P.herd, P.psychicVats); return s + b;
}

int main(int argc, char** argv) {
  string m = argc > 1 ? argv[1] : "";
  if (m == "replay") {
    // Every size and every mix in turn. In every other game the votes are scrambled, some left out,
    // so that all the lines of "Who wins" come up and not only the ones clever bots reach.
    int count = atoi(argv[2]); vector<Mix> M; for (int N = 3; N <= 10; N++) { auto a = allMixes(N); for (int i = 0; i < 40; i++) M.push_back(mk(N, a[(i * 7) % a.size()])); }
    Rng g(2026); for (int i = 0; i < count; i++) {
      const Mix& D = M[i % M.size()]; Policy P = uniform(D); Opt o; o.noise = i % 3 ? 0.15 : 0; Game G(D, P, g, o); Result r = G.play(); int N = D.N;
      bool scrambled = (i / M.size()) % 2; if (scrambled) { for (int j = 0; j < N; j++) r.vote[j] = g.i(5) ? G.other(j) : -1; r.v = judge(N, r.fin, r.vote); }
      int a[MX], b[MX], x[MX], y[MX]; for (int j = 0; j < N; j++) { a[j] = r.truth[j].a; b[j] = r.truth[j].b; x[j] = r.truth[j].x; y[j] = r.truth[j].y; }
      int out[MX]; for (int j = 0; j < N; j++) out[j] = r.v.out[j];
      printf("{\"dealt\":%s,\"vats\":%s,\"a\":%s,\"b\":%s,\"x\":%s,\"y\":%s,\"votes\":%s,\"final\":%s,\"finalVats\":%s,\"out\":%s,\"winner\":\"%s\",\"scrambled\":%d}\n",
        nums(r.orig, N).c_str(), nums(r.vat0, 3).c_str(), nums(a, N).c_str(), nums(b, N).c_str(), nums(x, N).c_str(), nums(y, N).c_str(), nums(r.vote, N).c_str(), nums(r.fin, N).c_str(), nums(r.vat1, 3).c_str(), nums(out, N).c_str(),
        r.v.crew ? "crew" : r.v.monster ? "monster" : "nobody", (int)scrambled);
    }
  } else if (m == "search") {
    int N = atoi(argv[2]), T = argc > 3 ? atoi(argv[3]) : 3; auto all = allMixes(N, argc > 4 ? atoi(argv[4]) : 0); auto t0 = chrono::steady_clock::now();
    Opt nz; nz.noise = 0.15; Opt nz2; nz2.noise = 0.4;
    struct Row { double off; int i; string s; }; vector<Row> rows;
    // Look 1: short training, 6,000 games each way.
    par(all.size(), T, [&](int i) { Mix D = mk(N, all[i]); Policy P = train(D, 50, 300, 1000 + i); Stat s = measure(D, P, 6000, 5000 + i), z = measure(D, P, 6000, 9000 + i, nz);
      double off = max(fabs(s.crew / s.n - .5), fabs(z.crew / z.n - .5)); lock_guard<mutex> l(mu); rows.push_back({off, i, "\"quick\":" + js(s) + ",\"quickSloppy\":" + js(z)}); });
    sort(rows.begin(), rows.end(), [](const Row& a, const Row& b) { return a.off != b.off ? a.off < b.off : a.i < b.i; });
    int pass = 0; for (auto& r : rows) pass += r.off <= .10; fprintf(stderr, "%d players: %zu mixes, %d pass the quick look, %.0fs\n", N, all.size(), pass, chrono::duration<double>(chrono::steady_clock::now() - t0).count());
    // Look 2, on every mix within 12 points of even (at least the closest 8): bots trained again from
    // scratch and for longer, then 50,000 fresh games each way.
    int K = 0; while (K < (int)rows.size() && (rows[K].off <= .12 || K < 8)) K++;
    par(K, T, [&](int j) { Mix D = mk(N, all[rows[j].i]); Policy P = train(D, 100, 300, 777000 + rows[j].i); int G = 50000;
      Stat s = measure(D, P, G, 31000 + j), z = measure(D, P, G, 47000 + j, nz), zz = measure(D, P, 5000, 53000 + j, nz2);
      string e = ",\"trained\":" + js(s) + ",\"sloppy\":" + js(z) + ",\"verySloppy\":" + js(zz) + ",\"lies\":" + lies(P, D); lock_guard<mutex> l(mu); rows[j].s += e; });
    printf("[\n"); for (size_t j = 0; j < rows.size(); j++) printf("{\"players\":%d,\"cards\":[%s],%s}%s\n", N, names(all[rows[j].i]).c_str(), rows[j].s.c_str(), j + 1 < rows.size() ? "," : ""); printf("]\n");
    fprintf(stderr, "%d players: %d looked at again, %.0fs in all\n", N, K, chrono::duration<double>(chrono::steady_clock::now() - t0).count());
  } else if (m == "habits") {
    int N = atoi(argv[2]); VI c; for (int i = 3; i < argc; i++) for (int r = 0; r < NR; r++) if (!strcmp(argv[i], CARD[r])) c.push_back(r);
    Mix D = mk(N, c); double gain; Policy P = train(D, 100, 300, 4242, &gain); Rng g(99); Game G(D, P, g, Opt());
    double n = 0, same = 0, crewVotes = 0, against = 0, cleared = 0, named = 0, namedOut = 0, wrong = 0, wrongOut = 0, allBad = 0, table = 0, tableCrew = 0, none = 0, noneCrew = 0, owns = 0;
    for (int k = 0; k < 20000; k++) { Result r = G.play(); n++; int8_t o[MX]; uint16_t W = 0; int mon = 0; bool own = false;
      for (int i = 0; i < N; i++) { o[i] = r.orig[i]; if (o[i] == MONSTER) W |= 1u << i; mon += r.fin[i] == MONSTER; own |= r.conf[i]; } owns += own; allBad += mon == N;
      if (mon) { table++; tableCrew += r.v.crew; } else { none++; noneCrew += r.v.crew; }
      int votes[MX] = {0}, voters = 0;
      for (int i = 0; i < N; i++) { auto q = G.post(i, o, W, r.truth); if (q.tot <= 0 || q.selfBad > 0.5) continue; voters++; votes[r.vote[i]]++; if (r.quiet) continue;
        double top = 0; for (int j = 0; j < N; j++) if (j != i) top = max(top, q.hit[j]); crewVotes++; against += q.hit[r.vote[i]] < top - 0.1; cleared += q.hit[r.vote[i]] < 0.001 && top > 0.1; }
      if (!r.quiet && voters > 1) same += *max_element(votes, votes + N) >= voters - 1;
      for (int i = 0; i < N; i++) if (r.cl[i].c == PSYCHIC && r.cl[i].b < 0 && r.cl[i].x == MONSTER) { if (o[i] == PSYCHIC) { named++; namedOut += r.v.out[r.cl[i].a]; } else { wrong++; wrongOut += r.v.out[r.cl[i].a]; } }
    }
    printf("{\"players\":%d,\"cards\":[%s],\"crewWinWithMonster\":%.3f,\"crewWinNoMonster\":%.3f,\"crewVoteAsOne\":%.3f,\"voteAgainstOwnBestGuess\":%.3f,\"voteForSomeoneTheyKnowIsWrong\":%.3f,\"trueAccusations\":%.3f,\"accusedGoesOut\":%.3f,\"falseAccusations\":%.3f,\"falselyAccusedGoesOut\":%.3f,\"someoneOwnsUp\":%.3f,\"everyoneIsAMonster\":%.3f,\"bestSingleLieGain\":%.3f,\"lies\":%s}\n",
      N, names(c).c_str(), tableCrew / max(1., table), noneCrew / max(1., none), same / n, against / max(1., crewVotes), cleared / max(1., crewVotes), named / n, namedOut / max(1., named), wrong / n, wrongOut / max(1., wrong), owns / n, allBad / n, gain, lies(P, D).c_str());
  } else if (m == "show") {
    int N = atoi(argv[2]); VI c; for (int i = 5; i < argc; i++) for (int r = 0; r < NR; r++) if (!strcmp(argv[i], CARD[r])) c.push_back(r);
    Mix D = mk(N, c); Policy P = train(D, 60, 300, 1); printf("%s\n", lies(P, D).c_str()); Rng g(atoi(argv[3])); Game G(D, P, g, Opt());
    for (int k = 0; k < atoi(argv[4]); k++) { Result r = G.play(); int8_t o[MX]; auto pub = G.post(-1, o, 0, r.truth);
      printf("--- vats %s %s %s | quiet %.2f | %s\n", CARD[r.vat0[0]], CARD[r.vat0[1]], CARD[r.vat0[2]], pub.quiet, r.v.crew ? "CREW WIN" : r.v.monster ? "MONSTER SIDE WINS" : "NOBODY WINS");
      for (int q = 0; q < N; q++) { int i = G.order[q]; Claim& x = r.cl[i]; string s = string("I'm the ") + CARD[x.c];
        if (x.c == PSYCHIC) s += x.b < 0 ? ", seat " + to_string(x.a) + " is " + CARD[x.x] : string(", vats hold ") + CARD[x.x] + " and " + CARD[x.y];
        if (x.c == THIEF) s += ", took " + string(CARD[x.x]) + " from seat " + to_string(x.a);
        if (x.c == TECH) s += ", swapped " + to_string(x.a) + " and " + to_string(x.b);
        if (x.c == GUARD) s += ", now " + string(CARD[x.x]);
        printf("  seat %d %-9s-> %-9s table says %.2f  votes %d %s  \"%s\"%s\n", i, CARD[r.orig[i]], CARD[r.fin[i]], pub.hit[i], r.vote[i], r.v.out[i] ? "OUT" : "   ", s.c_str(), r.conf[i] ? " ...then owns up" : ""); } }
  } else { fprintf(stderr, "run replay COUNT | run search N [threads] | run habits N cards... | run show N SEED COUNT cards...\n"); return 1; }
}
