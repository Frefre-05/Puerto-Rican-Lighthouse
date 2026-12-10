/*
  One place's page.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderPlace(c) {
    const { D, s, st, out } = c;
    const r = D.res.filter((x) => x.id === st.id)[0] || D.res[0];
    {
      const b = this.badge(r),
        sts = this.status(r.hours),
        n = this.now(),
        checked = st.bring[r.id] || [];
      const langMap = { es: s.lEs, en: s.lEn, asl: s.lAsl },
        accMap = {
          wheelchair: s.aWheel,
          parking: s.aPark,
          transit: s.aTransit,
          phone: s.aPhone,
          chat: s.aChat,
        };
      const hrs = !r.hours
        ? [{ day: s.hoursUnknown, text: '', border: '0', weight: '400', bg: 'transparent' }]
        : this.is247(r.hours)
          ? [{ day: s.open247, text: '', border: '0', weight: '700', bg: 'transparent' }]
          : [1, 2, 3, 4, 5, 6, 0].map((d, i) => ({
              day:
                s.days[d].charAt(0).toUpperCase() +
                s.days[d].slice(1) +
                (d === n.dow ? ' (' + s.today + ')' : ''),
              text: r.hours[d].length
                ? r.hours[d].map((h) => this.time(h[0]) + ' – ' + this.time(h[1])).join(', ')
                : s.closedDay,
              border: i ? '1px solid #DCE5E3' : '0',
              weight: d === n.dow ? '700' : '400',
              bg: d === n.dow ? '#FDF4E1' : 'transparent',
            }));
      const relScore = (x) =>
        (x.town === r.town && r.town !== 'islandwide' ? 2 : 0) +
        (x.cat === r.cat ? 3 : 0) +
        (r.town !== 'islandwide' && this.regOf(x.town) === this.regOf(r.town) ? 1 : 0);
      const related = D.res
        .filter((x) => x.id !== r.id && x.town !== 'islandwide' && relScore(x) >= 3)
        .sort((a, c) => relScore(c) - relScore(a) || this.L(a.name).localeCompare(this.L(c.name)))
        .slice(0, 3);
      const srcs = r.src.map((id) => D.src.filter((x) => x.id === id)[0]).filter(Boolean);
      out.d = Object.assign(
        {
          name: this.L(r.name),
          summary: this.L(r.summary),
          desc: this.L(r.desc),
          elig: this.L(r.elig),
          townLabel: this.townName(r.town),
          costWord: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall,
          apptWord: r.appt ? s.appt : r.hours ? s.walk : s.apptAsk,
          showServices:
            r.services.length > 1 ||
            (r.services.length === 1 &&
              this.L(r.services[0]).replace(/\.$/, '') !== this.L(r.summary).replace(/\.$/, '')),
          catName: this.L(D.catById[r.cat].name),
          catColor: this.catColor(r.cat),
          icon: this.icon(r.cat),
          badge: b.text,
          badgeStyle: b.style,
          statusWord: sts.word,
          statusDetail: sts.detail,
          statusColor: sts.unknown ? '#3E545C' : sts.open ? '#1B6B3F' : '#A33A22',
          statusBg: sts.unknown ? '#EEF3F2' : sts.open ? '#EEF7F1' : '#FBEEEB',
          cost: r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall,
          appt: r.appt ? s.appt : r.hours ? s.walk : s.callHoursDetail,
          costLine: [
            r.cost === 'free' ? s.free : r.cost === 'low' ? s.low : s.askCall,
            r.appt ? s.appt : r.hours ? s.walk : '',
          ]
            .filter(Boolean)
            .join(' · '),
          hasPhone: !!r.phone,
          noPhone: !r.phone,
          hasMaps: !!r.maps,
          noMaps: !r.maps && !r.verified,
          maps: r.maps || '',
          mapsAria: this.fmt(s.mapsAria, { x: this.L(r.name) }),
          notice: s.realNotice,
          noticeStyle: 'border-left: 4px solid #1B6B3F',
          services: r.services.map((x) => ({ text: this.L(x) })),
          hasBring: r.bring.length > 0,
          noBring: r.bring.length === 0,
          bring: r.bring.map((x, i) => ({
            id: 'b-' + i,
            text: this.L(x),
            checked: checked.indexOf(i) > -1,
            strike: checked.indexOf(i) > -1 ? 'line-through' : 'none',
            toggle: () => {
              const c = checked.slice(),
                j = c.indexOf(i);
              if (j > -1) c.splice(j, 1);
              else c.push(i);
              const all = Object.assign({}, st.bring);
              all[r.id] = c;
              this.setState({ bring: all });
            },
          })),
          hours: hrs,
          addr: this.L(r.addr),
          phone: r.phone + (r.phoneAlt ? ' · ' + r.phoneAlt : ''),
          hasWeb: !!r.web,
          web: r.web || '',
          webLabel: (r.web || '').replace(/^https?:\/\//, ''),
          langs: r.langs.map((l) => langMap[l]).join(', ') || s.askCall,
          access: r.access.map((a) => accMap[a]).join(', ') || s.askCall,
          hasSources: srcs.length > 0,
          sources: srcs.map((x, k) => ({
            url: x.url,
            title: x.title,
            pub: x.pub,
            sep: k < srcs.length - 1 ? '; ' : '.',
          })),
          hasRelated: related.length > 0,
          related: related.map((x, i) =>
            Object.assign(
              {
                name: this.L(x.name),
                summary: this.L(x.summary),
                town: this.townName(x.town),
                catName: this.L(D.catById[x.cat].name),
                catColor: this.catColor(x.cat),
                tint: this.catTint(x.cat),
                icon: this.icon(x.cat),
                costShort: x.cost === 'free' ? s.free : x.cost === 'low' ? s.low : s.pricesVary,
                border: i ? '1px solid #DCE5E3' : '0',
                open: () => this.go('detail', x.id),
                toggleSave: () => this.toggleSave('r', x.id),
              },
              this.saveLook(st.plan.r.indexOf(x.id) > -1),
            ),
          ),
          tel:
            'tel:' +
            (r.phone || '').split(/ext/i)[0].replace(/[^0-9]/g, '') +
            ((r.phone || '').match(/ext\.?\s*(\d+)/i)
              ? ',' + (r.phone || '').match(/ext\.?\s*(\d+)/i)[1]
              : ''),
          callText: this.fmt(s.callX, { x: r.phone || '' }),
          todo: (r.todo || []).map((x) => ({ text: this.L(x) })),
          hoursLine: r.hours ? sts.word + (sts.detail ? ', ' + sts.detail : '') : s.hoursCall,
          hasHoursList: !!r.hours && !this.is247(r.hours),
          servicesLine: r.services.map((x) => this.L(x).replace(/\.$/, '')).join(', '),
          toggleSave: () => this.toggleSave('r', r.id),
          copy: () =>
            this.copyShow(
              [
                this.L(r.name),
                '',
                s.phone + ': ' + (r.phone || s.askCall) + (r.phoneAlt ? ' / ' + r.phoneAlt : ''),
                s.location + ': ' + this.L(r.addr),
                s.hours +
                  ': ' +
                  hrs
                    .filter((h) => h.text !== s.closedDay)
                    .map((h) => (h.text ? h.day.replace(' (' + s.today + ')', '') + ' ' + h.text : h.day))
                    .join('; '),
              ]
                .concat(r.maps ? [s.maps + ': ' + r.maps] : [])
                .concat(['', s.copyFooter])
                .filter((x, k) => x !== '' || k > 1)
                .join('\n'),
            ),
        },
        this.saveLook(st.plan.r.indexOf(r.id) > -1),
      );
    }

    Object.assign(c, { r });
  },
});
