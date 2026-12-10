/*
  Sources & metrics page.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderSources(c) {
    const { D, s, st, lang, out } = c;
    {
      const tabs = [
        ['sources', s.tSources + ' (' + D.src.length + ')'],
        ['metrics', s.tMetrics],
        ['suggest', s.tSuggest],
      ];
      out.aboutTabs = tabs.map((tb) => ({
        label: tb[1],
        on: st.tab === tb[0] ? 'true' : 'false',
        bar: st.tab === tb[0] ? '#F0A81C' : 'transparent',
        color: st.tab === tb[0] ? '#0B6475' : '#10262E',
        pick: () => this.setState({ tab: tb[0] }),
      }));
      out.tabData = st.tab === 'data';
      out.tabSources = st.tab === 'sources';
      out.tabMetrics = st.tab === 'metrics';
      out.tabSuggest = st.tab === 'suggest';
      out.sources = D.src.map((x, i) => ({
        n: i + 1,
        url: x.url,
        title: x.title,
        pub: x.pub,
        use: this.L(x.use),
        border: i ? '1px solid #DCE5E3' : '0',
      }));
      out.sourcesShown = st.srcAll ? out.sources : out.sources.slice(0, 10);
      out.srcMore = out.sources.length > 10;
      out.srcBtn = st.srcAll ? s.srcFewer : this.fmt(s.srcAllX, { n: out.sources.length });
      out.srcToggle = () => this.setState({ srcAll: !st.srcAll });
      const GL =
        lang === 'es'
          ? [
              [
                '9 de 10',
                'Las personas encuentran el lugar correcto',
                'Tasa de éxito',
                'observamos a personas reales hacer tareas como "buscar ayuda legal gratis en Ponce"',
              ],
              [
                '1 min',
                'Lo encuentran en un minuto o menos',
                'Tiempo por tarea',
                'medimos cada intento, desde la página principal hasta el lugar correcto',
              ],
              [
                '80/100',
                'Dicen que es fácil de usar',
                'Puntuación SUS',
                'una encuesta estándar de 10 preguntas al final',
              ],
              [
                '1 de 10',
                'Pocas búsquedas salen vacías',
                'Tasa sin resultados',
                'cuántas búsquedas no muestran lugares',
              ],
              [
                '7 de 10',
                'Terminan las 4 preguntas rápidas',
                'Tasa de finalización',
                'cuántos que empiezan las preguntas llegan a sus resultados',
              ],
              [
                '0',
                'Ningún problema serio de accesibilidad',
                'WCAG 2.2 AA',
                'revisado con herramientas automáticas, teclado y lector de pantalla',
              ],
            ]
          : [
              [
                '9 in 10',
                'People find the right place',
                'Task success rate',
                'we watch real people try tasks like "find free legal help in Ponce"',
              ],
              [
                '1 min',
                'They find it in a minute or less',
                'Time on task',
                'we time each try, from the home page to the right place',
              ],
              [
                '80/100',
                'People say it is easy to use',
                'SUS score',
                'a standard 10-question survey after the test',
              ],
              [
                '1 in 10',
                'Few searches come up empty',
                'Zero-result rate',
                'how many searches show no places',
              ],
              [
                '7 in 10',
                'People finish the 4 quick questions',
                'Completion rate',
                'how many who start the questions reach their matches',
              ],
              [
                '0',
                'No serious accessibility problems',
                'WCAG 2.2 AA',
                'checked with automatic tools, a keyboard and a screen reader',
              ],
            ];
      out.goals = GL.map((g, i) => ({
        big: g[0],
        title: g[1],
        term: g[2],
        how: g[3],
        border: i ? '1px solid #DCE5E3' : '0',
      }));
      const CL =
        lang === 'es'
          ? [
              [
                '29/30',
                'Personas encontraron lo que buscaban',
                'Prueba con 30 personas reales: cerca del 97 %',
              ],
              [
                '21/21',
                'Pruebas automáticas aprobadas',
                'Pruebas en esta versión: datos, búsqueda, cada página, ambos idiomas',
              ],
              [
                '238/238',
                'Lugares con enlace a su fuente',
                'Cada lugar muestra de dónde salió su información',
              ],
              [
                '78/78',
                'Pueblos con al menos un lugar',
                'Todos los municipios de Puerto Rico están cubiertos',
              ],
              [
                '58/58',
                'Pruebas aprobadas en el primer prototipo',
                '8 de noviembre de 2026, antes de ampliar a todo Puerto Rico',
              ],
            ]
          : [
              ['29/30', 'People found what they were looking for', 'Test with 30 real people: about 97%'],
              [
                '21/21',
                'Automated checks passed',
                'Tests we run on this version: data, search, every page, both languages',
              ],
              ['238/238', 'Places link to a source', 'Every place shows where its information came from'],
              ['78/78', 'Towns have at least one place', 'Every municipality in Puerto Rico is covered'],
              [
                '58/58',
                'Tests passed on our first prototype',
                'November 8, 2026, before we expanded to all of Puerto Rico',
              ],
            ];
      out.checks = CL.map((c, i) => ({
        big: c[0],
        title: c[1],
        how: c[2],
        border: i ? '1px solid #DCE5E3' : '0',
      }));
      out.kpis = (
        lang === 'es'
          ? [
              [
                'Éxito al descubrir recursos',
                'Porcentaje de participantes que encuentran el recurso correcto en una prueba de usabilidad con 5 a 8 residentes.',
                '≥ 90 %',
              ],
              [
                'Tiempo para completar la tarea',
                'Segundos desde el inicio hasta el recurso correcto, cronometrados en las pruebas.',
                'Mediana ≤ 60 s',
              ],
              [
                'Efectividad de la búsqueda',
                'Porcentaje de búsquedas sin resultados, con un contador anónimo.',
                '≤ 10 %',
              ],
              [
                'Finalización del buscador guiado',
                'Porcentaje de personas que empiezan el buscador y ven sus resultados.',
                '≥ 70 %',
              ],
              [
                'Accesibilidad',
                'Problemas WCAG 2.2 AA en revisiones automáticas, con teclado y con lector de pantalla.',
                '0 críticos',
              ],
              [
                'Satisfacción',
                'Escala de Usabilidad del Sistema (SUS), 10 preguntas al final de cada prueba.',
                '≥ 80 de 100',
              ],
            ]
          : [
              [
                'Resource discovery success',
                'Share of participants who find the correct resource in a usability test with 5 to 8 residents.',
                '≥ 90%',
              ],
              [
                'Task completion time',
                'Seconds from the home page to the correct resource, timed during tests.',
                'Median ≤ 60 s',
              ],
              [
                'Search effectiveness',
                'Share of searches with zero results, from an anonymous counter.',
                '≤ 10%',
              ],
              ['Finder completion', 'Share of people who start the finder and reach their matches.', '≥ 70%'],
              [
                'Accessibility',
                'WCAG 2.2 AA issues in automated, keyboard and screen reader reviews.',
                '0 critical',
              ],
              [
                'Satisfaction',
                'System Usability Scale (SUS), 10 questions at the end of each test.',
                '≥ 80 of 100',
              ],
            ]
      ).map((k) => ({ name: k[0], what: k[1], target: k[2] }));
      out.measured = (
        lang === 'es'
          ? [
              'Esta versión (24 de noviembre de 2026): 21 de 21 pruebas de datos y lógica aprobadas',
              '238 de 238 lugares tienen un enlace a su fuente, y los 78 municipios tienen al menos un lugar',
              '238 de 238 páginas de lugares abren sin errores, y el sitio cambia bien entre inglés y español',
              'Prototipo anterior (8 de noviembre de 2026): 58 de 58 pruebas funcionales y 72 combinaciones de página, idioma y pantalla aprobadas. Aún no se han repetido en esta versión.',
            ]
          : [
              'This version (November 24, 2026): 21 of 21 data and logic checks passed',
              '238 of 238 places link to a source, and all 78 municipalities have at least one place',
              '238 of 238 place pages open without errors, and the site switches correctly between English and Spanish',
              'Earlier prototype (November 8, 2026): 58 of 58 functional tests and 72 page, language and screen-size combinations passed. These have not been re-run on this version yet.',
            ]
      ).map((t) => ({ text: t }));
      const sg = st.sg,
        setSg = (p) => this.setState({ sg: Object.assign({}, sg, p) });
      const errs = [];
      if (sg.tried && sg.org.trim().length < 2) errs.push(s.eOrg);
      if (sg.tried && !sg.town) errs.push(s.eTown);
      if (sg.tried && sg.desc.trim().length < 20) errs.push(s.eDesc);
      const bad = (cond) => (cond ? '2px solid #A33A22' : '1px solid #8FA5A2');
      out.sg = {
        org: sg.org,
        town: sg.town,
        desc: sg.desc,
        sent: sg.sent,
        onOrg: (e) => setSg({ org: e.target.value, sent: false }),
        onTown: (e) => setSg({ town: e.target.value, sent: false }),
        onDesc: (e) => setSg({ desc: e.target.value, sent: false }),
        orgBad: sg.tried && sg.org.trim().length < 2 ? 'true' : 'false',
        townBad: sg.tried && !sg.town ? 'true' : 'false',
        descBad: sg.tried && sg.desc.trim().length < 20 ? 'true' : 'false',
        orgBorder: bad(sg.tried && sg.org.trim().length < 2),
        townBorder: bad(sg.tried && !sg.town),
        descBorder: bad(sg.tried && sg.desc.trim().length < 20),
        hasErrors: errs.length > 0,
        errTitle: errs.length === 1 ? s.sErr1 : this.fmt(s.sErrN, { n: errs.length }),
        errors: errs.map((t) => ({ text: t })),
        contact: sg.contact,
        email: sg.email,
        onContact: (e) => setSg({ contact: e.target.value, sent: false }),
        onEmail: (e) => setSg({ email: e.target.value, sent: false }),
        towns: D.towns.map((x) => ({ id: x.id, name: x.name, sel: sg.town === x.id })),
        submit: (ev) => {
          try {
            if (ev && ev.preventDefault) ev.preventDefault();
          } catch (x) {
            /* nothing to stop */
          }
          const ok = sg.org.trim().length >= 2 && sg.town && sg.desc.trim().length >= 20;
          if (!ok) {
            setSg({ tried: true, sent: false });
            return;
          }
          const tn = (D.towns.filter((x) => x.id === sg.town)[0] || { name: sg.town }).name;
          const item = {
            org: sg.org.trim(),
            town: tn,
            desc: sg.desc.trim(),
            contact: sg.contact.trim(),
            email: sg.email.trim(),
            at: new Date().toISOString(),
          };
          // 1) keep it in this browser, so the team inbox below shows it
          const inbox = [item].concat(st.inbox || []).slice(0, 50);
          try {
            window.localStorage.setItem('prl-suggestions-v1', JSON.stringify(inbox));
          } catch (e) {
            /* storage blocked */
          }
          // 2) on the published site, send it to the team through Netlify Forms (it emails the team)
          try {
            if (/netlify\.app$/.test(window.location.hostname)) {
              const body = new URLSearchParams({
                'form-name': 'suggest-place',
                org: item.org,
                town: item.town,
                desc: item.desc,
                contact: item.contact,
                email: item.email,
              }).toString();
              fetch('/', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: body,
              }).catch(() => {});
            }
          } catch (e) {
            /* offline: it is still saved in this browser */
          }
          this.setState({
            inbox: inbox,
            sg: { org: '', town: '', desc: '', contact: '', email: '', tried: false, sent: true },
          });
        },
      };
      out.inbox = (st.inbox || []).map((x, i) => ({
        org: x.org,
        town: x.town,
        desc: x.desc,
        contact: x.contact,
        hasContact: !!x.contact,
        email: x.email,
        hasEmail: !!x.email,
        isNew: i === 0 && sg.sent,
        when: this.dfmt(new Date(x.at), {
          month: 'short',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        }),
        border: i ? '1px solid #DCE5E3' : '0',
      }));
      out.inboxEmpty = !out.inbox.length;
      out.inboxHas = out.inbox.length > 0;
    }
  },
});
