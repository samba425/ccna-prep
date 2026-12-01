/* Subnetting math, VLSM planner, and practice-question generators (no UI here). */
(function () {
  const Z = window.Z2H, N = (Z.net = {});
  const U = (n) => n >>> 0;
  N.valid = (s) => { const m = String(s).trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/); return !!m && m.slice(1).every((x) => Number(x) <= 255); };
  N.toInt = (s) => String(s).trim().split('.').reduce((a, o) => a * 256 + Number(o), 0);
  N.dotted = (n) => [24, 16, 8, 0].map((sh) => (U(n) >>> sh) & 255).join('.');
  N.bin32 = (n) => U(n).toString(2).padStart(32, '0');
  N.maskOf = (p) => (p <= 0 ? 0 : U(0xFFFFFFFF << (32 - p)));
  N.wildcard = (p) => U(~N.maskOf(p));
  N.classOf = (ip) => { const f = U(ip) >>> 24; return f < 128 ? 'A' : f < 192 ? 'B' : f < 224 ? 'C' : f < 240 ? 'D' : 'E'; };
  N.isPrivate = (ip) => { const a = U(ip) >>> 24, b = (U(ip) >>> 16) & 255; return a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168); };
  N.calc = function (ipStr, prefix) {
    const ip = N.toInt(ipStr), mask = N.maskOf(prefix), net = U(ip & mask), bcast = U(net | U(~mask));
    const hosts = prefix >= 32 ? 1 : prefix === 31 ? 2 : Math.pow(2, 32 - prefix) - 2;
    const first = prefix >= 31 ? net : net + 1, last = prefix >= 31 ? bcast : bcast - 1;
    const oct = Math.min(4, Math.floor(prefix / 8) + 1), mo = (mask >>> (8 * (4 - oct))) & 255, block = prefix >= 32 ? 1 : 256 - mo;
    const cls = N.classOf(ip), def = { A: 8, B: 16, C: 24 }[cls]; let subnetsOfClass = null, borrowed = 0;
    if (def && prefix >= def) { borrowed = prefix - def; subnetsOfClass = Math.pow(2, borrowed).toLocaleString(); }
    return { ip, mask, net, bcast, first, last, hosts, block, cls, borrowed, subnetsOfClass, wildcard: N.wildcard(prefix), prefix };
  };
  N.parseCidr = (s) => { const m = String(s).trim().match(/^(\d{1,3}(?:\.\d{1,3}){3})\s*\/\s*(\d{1,2})$/); if (!m || !N.valid(m[1]) || Number(m[2]) > 32) return null; return { ip: m[1], prefix: Number(m[2]) }; };
  N.maskToPrefix = (s) => { if (!N.valid(s)) return null; const b = N.bin32(N.toInt(s)); return /^1*0*$/.test(b) ? b.indexOf('0') < 0 ? 32 : b.indexOf('0') : null; };
  N.prefixForHosts = (hosts) => { let h = 2; while (Math.pow(2, h) - 2 < hosts) h++; return 32 - h; };

  /* VLSM: allocate largest requirement first, each block aligned to its size. */
  N.vlsm = function (baseCidr, needs) {
    const b = N.parseCidr(baseCidr); if (!b) return { error: 'Enter the block like 192.168.10.0/24' };
    const base = U(N.toInt(b.ip) & N.maskOf(b.prefix)), end = U(base + Math.pow(2, 32 - b.prefix) - 1);
    const reqs = needs.filter((n) => n.hosts > 0).map((n, i) => ({ name: n.name || 'LAN ' + (i + 1), hosts: n.hosts })).sort((a, b2) => b2.hosts - a.hosts);
    let ptr = base; const rows = [];
    for (const r of reqs) {
      const p = r.hosts === 2 && false ? 30 : N.prefixForHosts(r.hosts), size = Math.pow(2, 32 - p);
      if (ptr % size) ptr += size - (ptr % size);
      if (ptr + size - 1 > end) return { error: 'Not enough space: "' + r.name + '" does not fit in ' + baseCidr + '. Use a larger block.', rows };
      const c = N.calc(N.dotted(ptr), p);
      rows.push({ name: r.name, need: r.hosts, prefix: p, mask: N.dotted(c.mask), net: N.dotted(c.net), first: N.dotted(c.first), last: N.dotted(c.last), bcast: N.dotted(c.bcast), hosts: c.hosts, spare: c.hosts - r.hosts });
      ptr += size;
    }
    const used = ptr - base, total = Math.pow(2, 32 - b.prefix);
    return { rows, used, total, freeFrom: ptr <= end ? N.dotted(ptr) : null, freeCount: total - used };
  };

  /* Practice generator. Levels: 1 class C, 2 mixed B/C with /25-/30 and /17-/29, 3 hard. */
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = (a) => a[rnd(0, a.length - 1)];
  N.question = function (level) {
    level = level || 1;
    let first, pre;
    if (level === 1) { first = pickOne([192, 193, 200, 198]); pre = rnd(25, 30); }
    else if (level === 2) { first = pickOne([172, 192, 10, 150]); pre = first === 192 ? rnd(25, 30) : rnd(17, 28); }
    else { first = pickOne([10, 172, 130, 192]); pre = rnd(9, 29); }
    const ipS = [first === 172 ? rnd(16, 31) : first, rnd(0, 255), rnd(0, 255), rnd(1, 254)];
    if (first === 172) { ipS[0] = 172; ipS[1] = rnd(16, 31); } else if (first === 192) ipS[1] = 168; else if (first === 10) ipS[0] = 10;
    const ipStr = ipS.join('.'); const c = N.calc(ipStr, pre);
    const kinds = ['net', 'bcast', 'first', 'last', 'hosts', 'mask'];
    const kind = level === 1 ? pickOne(['net', 'bcast', 'hosts', 'first']) : pickOne(kinds);
    const label = { net: 'network address', bcast: 'broadcast address', first: 'first usable host address', last: 'last usable host address', hosts: 'number of usable host addresses', mask: 'subnet mask in dotted decimal' }[kind];
    const ans = kind === 'hosts' ? String(c.hosts) : kind === 'mask' ? N.dotted(c.mask) : N.dotted(c[kind]);
    const why = [
      `Mask /${pre} = ${N.dotted(c.mask)}. There are ${32 - pre} host bits, so a subnet has 2^${32 - pre} = ${Math.pow(2, 32 - pre).toLocaleString()} addresses and the block size in the interesting octet is ${c.block}.`,
      `Network address = ${N.dotted(c.net)} (the address ANDed with the mask). Broadcast = ${N.dotted(c.bcast)}. Usable hosts run from ${N.dotted(c.first)} to ${N.dotted(c.last)}, which is ${c.hosts.toLocaleString()} hosts.`,
    ].join(' ');
    return { ip: ipStr, prefix: pre, kind, label, answer: ans, why, prompt: `Host ${ipStr}/${pre}: what is the ${label}?` };
  };
  N.checkAnswer = (q, input) => String(input).trim().replace(/,/g, '') === q.answer;
})();
