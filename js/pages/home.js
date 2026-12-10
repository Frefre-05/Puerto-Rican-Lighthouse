/*
  Home page: search box, topics, the map, this week's events and the 4 quick questions.
  Builds the values the page file uses. "c" holds things shared between pages
  (the data, the words, what the visitor picked) and "out" is what the page reads.
*/

Object.assign(Component.prototype, {
  renderHome(c) {
    const { D, s, st, f, lang, count, route, out } = c;
    const busy = () => {
      clearTimeout(this._lt);
      this._lt = setTimeout(() => this.setState({ loading: false }), 380);
    };
    const searchTo = (q) => {
      this.setState({
        f: Object.assign({}, f, { q: q, cats: [], town: '' }),
        homeQ: q,
        searched: true,
        questions: false,
        route: 'home',
        loading: true,
      });
      busy();
    };
    out.showHero = !st.questions;
    out.homeIdle = !st.searched && !st.questions;
    out.homeResults = !!st.searched && !st.questions;
    out.homeQuestions = !!st.questions;
    out.heroPad = '56px 24px 48px';
    out.startQuestions = () => {
      this.setState({
        questions: true,
        fd: { step: 0, needs: [], town: '', aud: [], prefs: [], err: false },
      });
      this.toTop();
    };
    out.backToSearch = () => this.setState({ questions: false });
    out.clearSearch = () =>
      this.setState({
        searched: false,
        homeQ: '',
        loading: false,
        f: Object.assign({}, f, { q: '', cats: [], town: '' }),
      });
    out.homeQ = st.homeQ;
    const readVal = (e) => {
      try {
        if (e && e.target && typeof e.target.value === 'string') return e.target.value;
        if (e && e.currentTarget && typeof e.currentTarget.value === 'string') return e.currentTarget.value;
      } catch (err) {
        /* ignore */
      }
      return null;
    };
    out.onHomeQ = (e) => {
      const v = readVal(e);
      if (v !== null) this.setState({ homeQ: v });
    };
    out.submitHome = () => {
      searchTo(String(this.state.homeQ || '').trim());
    };
    out.homeKey = (e) => {
      try {
        if (e && e.key === 'Enter') {
          if (e.preventDefault) e.preventDefault();
          const v = readVal(e);
          searchTo(String(v !== null ? v : this.state.homeQ || '').trim());
        }
      } catch (err) {
        searchTo(String(this.state.homeQ || '').trim());
      }
    };
    out.popular = s.popularTerms.map((p) => ({ label: p, go: () => searchTo(p) }));
    const catOrder = [
      'food',
      'health',
      'housing',
      'jobs',
      'seniors',
      'emergency',
      'education',
      'family',
      'legal',
      'transport',
    ];
    const catItem = (c, ci) => ({
      anim: st.catsClosing && ci >= 6 ? 'fx-unpop' : 'fx-pop',
      delay:
        (st.catsClosing ? (9 - ci) * 0.06 : ci >= 6 ? 0.12 + (ci - 6) * 0.07 : ci * 0.05).toFixed(2) + 's',
      name: this.L(c.name),
      blurb: this.L(c.blurb),
      count: count(D.res.filter((r) => r.cat === c.id).length),
      icon: this.icon(c.id),
      color: this.catColor(c.id),
      tint: this.catTint(c.id),
      go: () => {
        this.setState({
          f: Object.assign({}, f, { q: '', cats: [c.id], town: '' }),
          searched: true,
          homeQ: '',
          loading: true,
        });
        busy();
      },
    });
    out.homeCats = catOrder.slice(0, 6).map((id, ci) => catItem(D.catById[id], ci));
    out.homeCatsMore = st.catsOpen ? catOrder.slice(6).map((id, ci) => catItem(D.catById[id], ci + 6)) : [];
    out.catsOpen = st.catsOpen ? 'true' : 'false';
    out.catsLabel = st.catsOpen ? s.fewerTopics : s.moreTopics;
    out.toggleCats = () => {
      clearTimeout(this._ct);
      if (!st.catsOpen) {
        this.setState({ catsOpen: true, catsClosing: false, catsAnim: true });
        this._ct = setTimeout(() => this.setState({ catsAnim: false }), 520);
        return;
      }
      if (st.catsClosing) return;
      this.setState({ catsClosing: true, catsAnim: true });
      this._ct = setTimeout(
        () => this.setState({ catsOpen: false, catsClosing: false, catsAnim: false }),
        520,
      );
    };
    out.catsRows = st.catsOpen && !st.catsClosing ? '1fr' : '0fr';
    out.catsOverflow = st.catsOpen && !st.catsAnim ? 'visible' : 'hidden';
    {
      const MUNI = {
        aguadilla: ['Aguadilla', 'west'],
        isabela: ['Isabela', 'west'],
        aguada: ['Aguada', 'west'],
        rincon: ['Rincón', 'west'],
        moca: ['Moca', 'west'],
        sansebastian: ['San Sebastián', 'west'],
        anasco: ['Añasco', 'west'],
        lasmarias: ['Las Marías', 'west'],
        mayaguez: ['Mayagüez', 'west'],
        maricao: ['Maricao', 'west'],
        hormigueros: ['Hormigueros', 'west'],
        sangerman: ['San Germán', 'west'],
        caborojo: ['Cabo Rojo', 'west'],
        sabanagrande: ['Sabana Grande', 'west'],
        lajas: ['Lajas', 'west'],
        quebradillas: ['Quebradillas', 'north'],
        camuy: ['Camuy', 'north'],
        hatillo: ['Hatillo', 'north'],
        arecibo: ['Arecibo', 'north'],
        lares: ['Lares', 'north'],
        utuado: ['Utuado', 'north'],
        barceloneta: ['Barceloneta', 'north'],
        florida: ['Florida', 'north'],
        ciales: ['Ciales', 'north'],
        manati: ['Manatí', 'north'],
        morovis: ['Morovis', 'north'],
        vegabaja: ['Vega Baja', 'north'],
        vegaalta: ['Vega Alta', 'north'],
        dorado: ['Dorado', 'north'],
        corozal: ['Corozal', 'north'],
        naranjito: ['Naranjito', 'north'],
        toaalta: ['Toa Alta', 'north'],
        toabaja: ['Toa Baja', 'north'],
        bayamon: ['Bayamón', 'north'],
        catano: ['Cataño', 'north'],
        guaynabo: ['Guaynabo', 'north'],
        sanjuan: ['San Juan', 'north'],
        trujilloalto: ['Trujillo Alto', 'north'],
        carolina: ['Carolina', 'north'],
        adjuntas: ['Adjuntas', 'south'],
        jayuya: ['Jayuya', 'south'],
        penuelas: ['Peñuelas', 'south'],
        guayanilla: ['Guayanilla', 'south'],
        yauco: ['Yauco', 'south'],
        guanica: ['Guánica', 'south'],
        ponce: ['Ponce', 'south'],
        juanadiaz: ['Juana Díaz', 'south'],
        villalba: ['Villalba', 'south'],
        orocovis: ['Orocovis', 'south'],
        barranquitas: ['Barranquitas', 'south'],
        comerio: ['Comerío', 'south'],
        aibonito: ['Aibonito', 'south'],
        coamo: ['Coamo', 'south'],
        santaisabel: ['Santa Isabel', 'south'],
        salinas: ['Salinas', 'south'],
        cayey: ['Cayey', 'south'],
        guayama: ['Guayama', 'south'],
        arroyo: ['Arroyo', 'south'],
        patillas: ['Patillas', 'south'],
        aguasbuenas: ['Aguas Buenas', 'east'],
        caguas: ['Caguas', 'east'],
        cidra: ['Cidra', 'east'],
        canovanas: ['Canóvanas', 'east'],
        loiza: ['Loíza', 'east'],
        riogrande: ['Río Grande', 'east'],
        luquillo: ['Luquillo', 'east'],
        fajardo: ['Fajardo', 'east'],
        ceiba: ['Ceiba', 'east'],
        naguabo: ['Naguabo', 'east'],
        humacao: ['Humacao', 'east'],
        laspiedras: ['Las Piedras', 'east'],
        juncos: ['Juncos', 'east'],
        gurabo: ['Gurabo', 'east'],
        sanlorenzo: ['San Lorenzo', 'east'],
        yabucoa: ['Yabucoa', 'east'],
        maunabo: ['Maunabo', 'east'],
        vieques: ['Vieques', 'east'],
        culebra: ['Culebra', 'east'],
      };
      const SHAPE = {
        aguadilla: '79.8,86.3 87.0,69.3 81.0,37.8 141.0,27.7 144.2,27.8 140.0,76.3 93.4,93.6',
        isabela: '199.6,103.3 167.0,110.9 140.0,76.3 144.2,27.8 162.0,28.3 196.5,32.8',
        aguada: '67.5,156.9 48.1,112.7 51.6,111.5 54.0,110.2 75.0,97.6 79.8,86.3 93.4,93.6 103.3,139.9',
        rincon: '58.2,171.8 48.0,157.5 30.0,144.9 18.0,122.9 48.1,112.7 67.5,156.9',
        moca: '103.3,139.9 93.4,93.6 140.0,76.3 167.0,110.9 145.6,155.5',
        sansebastian: '215.3,175.7 149.8,168.8 145.6,155.5 167.0,110.9 199.6,103.3 228.6,112.1 243.3,129.7',
        anasco: '73.0,208.4 66.0,182.7 58.2,171.8 67.5,156.9 103.3,139.9 145.6,155.5 149.8,168.8 142.9,192.2',
        lasmarias: '158.5,240.6 142.9,192.2 149.8,168.8 215.3,175.7 228.9,214.6 162.5,242.2',
        mayaguez: '70.1,245.5 78.0,226.8 73.0,208.4 142.9,192.2 158.5,240.6 146.2,248.9',
        maricao: '240.1,275.6 184.6,275.6 162.5,242.2 228.9,214.6 266.3,236.2 267.0,248.5',
        hormigueros: '57.2,276.0 70.1,245.5 146.2,248.9 118.1,304.6',
        sangerman: '124.9,319.7 118.1,304.6 146.2,248.9 158.5,240.6 162.5,242.2 184.6,275.6 176.2,326.6',
        caborojo: '82.1,393.8 66.0,396.9 54.0,359.1 72.0,327.6 54.0,283.5 57.2,276.0 118.1,304.6 124.9,319.7',
        sabanagrande: '188.8,341.3 176.2,326.6 184.6,275.6 240.1,275.6 234.2,326.2',
        lajas: '185.7,384.3 132.0,384.3 82.1,393.8 124.9,319.7 176.2,326.6 188.8,341.3',
        quebradillas: '210.0,34.6 256.7,40.7 228.6,112.1 199.6,103.3 196.5,32.8',
        camuy: '256.7,40.7 258.0,40.9 292.9,43.0 276.8,135.0 243.3,129.7 228.6,112.1',
        hatillo: '292.9,43.0 312.0,44.1 339.6,45.9 335.4,138.9 308.4,153.3 276.8,135.0',
        arecibo: '339.6,45.9 360.0,47.2 398.3,45.2 411.5,90.2 389.7,147.2 335.4,138.9',
        lares: '266.3,236.2 228.9,214.6 215.3,175.7 243.3,129.7 276.8,135.0 308.4,153.3 303.3,196.0',
        utuado: '303.3,196.0 308.4,153.3 335.4,138.9 389.7,147.2 409.2,169.0 376.4,241.0',
        barceloneta: '398.3,45.2 420.0,44.1 462.0,47.2 482.6,45.0 464.5,100.3 411.5,90.2',
        florida: '409.2,169.0 389.7,147.2 411.5,90.2 464.5,100.3 480.2,128.7 439.2,172.5',
        ciales: '439.2,172.5 480.2,128.7 501.4,129.4 524.0,183.4 489.7,220.8 478.9,221.5',
        manati: '482.6,45.0 516.9,41.4 525.3,113.5 501.4,129.4 480.2,128.7 464.5,100.3',
        morovis: '524.0,183.4 501.4,129.4 525.3,113.5 549.0,117.6 560.0,128.1 566.6,181.4',
        vegabaja: '516.9,41.4 522.0,40.9 579.8,50.0 582.2,67.9 549.0,117.6 525.3,113.5',
        vegaalta: '560.0,128.1 549.0,117.6 582.2,67.9 611.0,100.7 602.7,121.8',
        dorado: '579.8,50.0 582.0,50.4 641.9,58.9 633.1,95.5 611.0,100.7 582.2,67.9',
        corozal: '566.6,181.4 560.0,128.1 602.7,121.8 615.4,146.0 594.4,188.8 578.8,189.8',
        naranjito: '594.4,188.8 615.4,146.0 655.9,143.2 673.0,164.5 666.5,182.3 612.5,199.5',
        toaalta: '655.9,143.2 615.4,146.0 602.7,121.8 611.0,100.7 633.1,95.5 657.7,111.8',
        toabaja: '641.9,58.9 648.0,59.8 675.6,58.4 683.5,96.0 657.7,111.8 633.1,95.5',
        bayamon: '673.0,164.5 655.9,143.2 657.7,111.8 683.5,96.0 701.7,102.1 695.8,158.3',
        catano: '675.6,58.4 708.0,56.7 737.0,61.8 714.4,99.5 701.7,102.1 683.5,96.0',
        guaynabo: '695.8,158.3 701.7,102.1 714.4,99.5 746.1,129.7 740.8,165.5 738.8,166.5',
        sanjuan: '737.0,61.8 762.0,66.2 781.3,69.0 773.2,107.9 746.1,129.7 714.4,99.5',
        trujilloalto: '740.8,165.5 746.1,129.7 773.2,107.9 811.5,144.4 811.5,156.8 764.4,172.6',
        carolina: '781.3,69.0 811.4,73.2 832.4,113.4 811.5,144.4 773.2,107.9',
        adjuntas: '267.0,248.5 266.3,236.2 303.3,196.0 376.4,241.0 381.8,266.0 313.6,286.7 302.1,283.7',
        jayuya: '384.1,268.1 381.8,266.0 376.4,241.0 409.2,169.0 439.2,172.5 478.9,221.5 443.6,275.4',
        penuelas: '375.5,362.0 348.0,359.1 335.6,359.9 313.6,286.7 381.8,266.0 384.1,268.1',
        guayanilla: '335.6,359.9 300.0,362.2 279.3,370.4 267.2,345.4 302.1,283.7 313.6,286.7',
        yauco: '234.2,326.2 240.1,275.6 267.0,248.5 302.1,283.7 267.2,345.4',
        guanica: '279.3,370.4 252.0,381.2 198.0,384.3 185.7,384.3 188.8,341.3 234.2,326.2 267.2,345.4',
        ponce: '445.5,367.3 408.0,365.4 375.5,362.0 384.1,268.1 443.6,275.4 445.5,278.6',
        juanadiaz: '493.0,372.9 468.0,368.5 445.5,367.3 445.5,278.6 519.7,309.5 521.9,324.3',
        villalba: '445.5,278.6 443.6,275.4 478.9,221.5 489.7,220.8 546.4,262.9 519.7,309.5',
        orocovis: '489.7,220.8 524.0,183.4 566.6,181.4 578.8,189.8 553.9,261.0 546.4,262.9',
        barranquitas: '553.9,261.0 578.8,189.8 594.4,188.8 612.5,199.5 626.4,239.1 577.3,270.2',
        comerio: '626.4,239.1 612.5,199.5 666.5,182.3 679.5,214.2 643.8,248.3',
        aibonito: '605.7,310.8 577.3,270.2 626.4,239.1 643.8,248.3 652.5,269.1 644.9,309.3',
        coamo: '521.9,324.3 519.7,309.5 546.4,262.9 553.9,261.0 577.3,270.2 605.7,310.8 581.6,344.4',
        santaisabel: '589.0,388.9 540.0,381.2 493.0,372.9 521.9,324.3 581.6,344.4',
        salinas:
          '663.3,384.1 660.0,384.3 600.0,390.6 589.0,388.9 581.6,344.4 605.7,310.8 644.9,309.3 665.3,328.8',
        cayey: '665.3,328.8 644.9,309.3 652.5,269.1 731.4,256.6 735.6,260.5 741.8,287.1 729.9,306.4',
        guayama: '719.8,381.2 663.3,384.1 665.3,328.8 729.9,306.4 734.5,325.0',
        arroyo: '780.8,374.7 780.0,374.8 720.0,381.2 719.8,381.2 734.5,325.0',
        patillas: '794.7,372.5 780.8,374.7 734.5,325.0 729.9,306.4 741.8,287.1 808.3,304.8 810.2,320.9',
        aguasbuenas: '679.5,214.2 666.5,182.3 673.0,164.5 695.8,158.3 738.8,166.5 719.6,232.2',
        caguas: '735.6,260.5 731.4,256.6 719.6,232.2 738.8,166.5 740.8,165.5 764.4,172.6 785.5,224.9',
        cidra: '652.5,269.1 643.8,248.3 679.5,214.2 719.6,232.2 731.4,256.6',
        canovanas: '811.5,156.8 811.5,144.4 832.4,113.4 867.1,113.4 876.6,185.8 830.4,174.8',
        loiza: '811.4,73.2 828.0,75.6 883.2,95.9 867.1,113.4 832.4,113.4',
        riogrande:
          '883.2,95.9 888.0,97.6 922.5,103.7 922.5,166.9 878.9,186.8 877.1,186.2 876.6,185.8 867.1,113.4',
        luquillo: '922.5,103.7 942.0,107.1 994.1,110.1 945.9,173.1 922.5,166.9',
        fajardo: '994.1,110.1 996.0,110.2 1020.0,138.6 1003.9,178.0 950.8,178.0 945.9,173.1',
        ceiba: '1003.9,178.0 1002.0,182.7 972.0,220.5 963.2,231.5 950.8,178.0',
        naguabo: '963.2,231.5 945.4,254.0 896.7,232.0 878.9,186.8 922.5,166.9 945.9,173.1 950.8,178.0',
        humacao: '945.4,254.0 942.0,258.3 912.0,308.7 899.8,319.3 860.4,283.9 896.7,232.0',
        laspiedras: '824.9,248.4 877.1,186.2 878.9,186.8 896.7,232.0 860.4,283.9 834.5,282.1',
        juncos: '796.7,225.4 830.4,174.8 876.6,185.8 877.1,186.2 824.9,248.4',
        gurabo: '785.5,224.9 764.4,172.6 811.5,156.8 830.4,174.8 796.7,225.4',
        sanlorenzo: '808.3,304.8 741.8,287.1 735.6,260.5 785.5,224.9 796.7,225.4 824.9,248.4 834.5,282.1',
        yabucoa: '899.8,319.3 876.0,340.2 859.1,352.0 810.2,320.9 808.3,304.8 834.5,282.1 860.4,283.9',
        maunabo: '859.1,352.0 840.0,365.4 794.7,372.5 810.2,320.9',
        vieques:
          '1032.0,282.2 1068.0,259.6 1116.0,255.1 1164.0,258.3 1206.0,267.7 1221.0,282.2 1182.0,294.8 1122.0,299.2 1062.0,296.1',
        culebra: '1179.0,156.2 1200.0,139.9 1227.0,141.7 1236.0,160.6 1212.0,170.1 1191.0,166.3',
      };
      const VIEWS = {
        all: 'translate(8.62px, 101.34px) scale(0.4647)',
        west1: 'translate(48.31px, -30.74px) scale(2.3130)',
        west2: 'translate(-14.49px, -166.42px) scale(1.9341)',
        west3: 'translate(-13.65px, -479.84px) scale(2.1328)',
        north1: 'translate(-186.63px, -19.21px) scale(1.6009)',
        north2: 'translate(-597.16px, -42.17px) scale(1.8462)',
        north3: 'translate(-1074.87px, -78.33px) scale(2.2311)',
        north4: 'translate(-1807.67px, -124.75px) scale(2.8322)',
        south1: 'translate(-204.27px, -313.60px) scale(1.7701)',
        south2: 'translate(-480.20px, -243.07px) scale(1.6351)',
        south3: 'translate(-646.10px, -260.90px) scale(1.6138)',
        south4: 'translate(-1221.94px, -507.75px) scale(2.1871)',
        east1: 'translate(-1329.67px, -294.65px) scale(2.1431)',
        east2: 'translate(-1894.31px, -111.58px) scale(2.3964)',
        east3: 'translate(-1157.88px, -237.19px) scale(1.6211)',
        east4: 'translate(-2071.54px, -259.16px) scale(2.0913)',
      };
      const AREAS = [
        ['west1', 'west', ['aguadilla', 'isabela', 'aguada', 'rincon', 'moca']],
        ['west2', 'west', ['sansebastian', 'anasco', 'lasmarias', 'mayaguez', 'maricao']],
        ['west3', 'west', ['hormigueros', 'sangerman', 'caborojo', 'sabanagrande', 'lajas']],
        ['north1', 'north', ['quebradillas', 'camuy', 'hatillo', 'arecibo', 'lares', 'utuado']],
        ['north2', 'north', ['barceloneta', 'florida', 'manati', 'ciales', 'vegabaja', 'morovis']],
        ['north3', 'north', ['vegaalta', 'dorado', 'corozal', 'toaalta', 'naranjito', 'toabaja']],
        ['north4', 'north', ['bayamon', 'catano', 'guaynabo', 'sanjuan', 'trujilloalto', 'carolina']],
        ['south1', 'south', ['guanica', 'yauco', 'guayanilla', 'penuelas', 'adjuntas']],
        ['south2', 'south', ['ponce', 'jayuya', 'juanadiaz', 'villalba', 'orocovis']],
        ['south3', 'south', ['coamo', 'santaisabel', 'barranquitas', 'aibonito', 'comerio']],
        ['south4', 'south', ['salinas', 'cayey', 'guayama', 'arroyo', 'patillas']],
        ['east1', 'east', ['aguasbuenas', 'caguas', 'cidra', 'gurabo', 'sanlorenzo', 'juncos']],
        ['east2', 'east', ['loiza', 'canovanas', 'riogrande', 'luquillo', 'fajardo']],
        ['east3', 'east', ['ceiba', 'naguabo', 'laspiedras', 'humacao', 'yabucoa', 'maunabo']],
        ['east4', 'east', ['vieques', 'culebra']],
      ];
      const AREA_OF = {
        aguadilla: 'west1',
        isabela: 'west1',
        aguada: 'west1',
        rincon: 'west1',
        moca: 'west1',
        sansebastian: 'west2',
        anasco: 'west2',
        lasmarias: 'west2',
        mayaguez: 'west2',
        maricao: 'west2',
        hormigueros: 'west3',
        sangerman: 'west3',
        caborojo: 'west3',
        sabanagrande: 'west3',
        lajas: 'west3',
        quebradillas: 'north1',
        camuy: 'north1',
        hatillo: 'north1',
        arecibo: 'north1',
        lares: 'north1',
        utuado: 'north1',
        barceloneta: 'north2',
        florida: 'north2',
        manati: 'north2',
        ciales: 'north2',
        vegabaja: 'north2',
        morovis: 'north2',
        vegaalta: 'north3',
        dorado: 'north3',
        corozal: 'north3',
        toaalta: 'north3',
        naranjito: 'north3',
        toabaja: 'north3',
        bayamon: 'north4',
        catano: 'north4',
        guaynabo: 'north4',
        sanjuan: 'north4',
        trujilloalto: 'north4',
        carolina: 'north4',
        guanica: 'south1',
        yauco: 'south1',
        guayanilla: 'south1',
        penuelas: 'south1',
        adjuntas: 'south1',
        ponce: 'south2',
        jayuya: 'south2',
        juanadiaz: 'south2',
        villalba: 'south2',
        orocovis: 'south2',
        coamo: 'south3',
        santaisabel: 'south3',
        barranquitas: 'south3',
        aibonito: 'south3',
        comerio: 'south3',
        salinas: 'south4',
        cayey: 'south4',
        guayama: 'south4',
        arroyo: 'south4',
        patillas: 'south4',
        aguasbuenas: 'east1',
        caguas: 'east1',
        cidra: 'east1',
        gurabo: 'east1',
        sanlorenzo: 'east1',
        juncos: 'east1',
        loiza: 'east2',
        canovanas: 'east2',
        riogrande: 'east2',
        luquillo: 'east2',
        fajardo: 'east2',
        ceiba: 'east3',
        naguabo: 'east3',
        laspiedras: 'east3',
        humacao: 'east3',
        yabucoa: 'east3',
        maunabo: 'east3',
        vieques: 'east4',
        culebra: 'east4',
      };
      const VIEWN = {
        all: [0.4647, 8.62, 101.34],
        west1: [2.313, 48.31, -30.74],
        west2: [1.9341, -14.49, -166.42],
        west3: [2.1328, -13.65, -479.84],
        north1: [1.6009, -186.63, -19.21],
        north2: [1.8462, -597.16, -42.17],
        north3: [2.2311, -1074.87, -78.33],
        north4: [2.8322, -1807.67, -124.75],
        south1: [1.7701, -204.27, -313.6],
        south2: [1.6351, -480.2, -243.07],
        south3: [1.6138, -646.1, -260.9],
        south4: [2.1871, -1221.94, -507.75],
        east1: [2.1431, -1329.67, -294.65],
        east2: [2.3964, -1894.31, -111.58],
        east3: [1.6211, -1157.88, -237.19],
        east4: [2.0913, -2071.54, -259.16],
      };
      const AC = {
        west1: [108.8, 99.8],
        west2: [162.6, 189.5],
        west3: [147.1, 318.8],
        north1: [304.0, 136.9],
        north2: [486.0, 131.2],
        north3: [616.2, 124.8],
        north4: [744.2, 114.7],
        south1: [284.9, 290.1],
        south2: [477.2, 271.0],
        south3: [586.3, 285.6],
        south4: [695.9, 323.6],
        east1: [760.4, 230.8],
        east2: [915.7, 130.0],
        east3: [899.3, 269.7],
        east4: [1134.0, 219.6],
      };
      const PINS = {
        west1: [
          { id: 'aguadilla', n: 16, left: 51.23, top: 29.23, sz: 1.0 },
          { id: 'isabela', n: 6, left: 73.52, top: 30.89, sz: 1.0 },
          { id: 'aguada', n: 3, left: 38.31, top: 67.63, sz: 1.0 },
          { id: 'rincon', n: 2, left: 24.53, top: 71.69, sz: 0.8 },
          { id: 'moca', n: 1, left: 58.24, top: 62.58, sz: 1.0 },
        ],
        west2: [
          { id: 'sansebastian', n: 1, left: 58.16, top: 28.98, sz: 1.0 },
          { id: 'anasco', n: 1, left: 30.61, top: 45.63, sz: 1.0 },
          { id: 'lasmarias', n: 1, left: 56.12, top: 58.68, sz: 1.0 },
          { id: 'mayaguez', n: 15, left: 38.23, top: 70.4, sz: 1.0 },
          { id: 'maricao', n: 1, left: 69.05, top: 82.26, sz: 1.0 },
        ],
        west3: [
          { id: 'hormigueros', n: 1, left: 33.87, top: 26.14, sz: 1.0 },
          { id: 'sangerman', n: 1, left: 51.13, top: 40.84, sz: 1.0 },
          { id: 'caborojo', n: 1, left: 30.79, top: 54.0, sz: 1.0 },
          { id: 'sabanagrande', n: 2, left: 70.96, top: 47.79, sz: 0.9 },
          { id: 'lajas', n: 1, left: 47.77, top: 72.62, sz: 1.0 },
        ],
        north1: [
          { id: 'quebradillas', n: 1, left: 28.28, top: 22.34, sz: 0.6 },
          { id: 'camuy', n: 2, left: 38.19, top: 38.35, sz: 1.0 },
          { id: 'hatillo', n: 2, left: 51.14, top: 42.92, sz: 1.0 },
          { id: 'arecibo', n: 13, left: 67.86, top: 32.64, sz: 1.0 },
          { id: 'lares', n: 2, left: 38.76, top: 69.87, sz: 1.0 },
          { id: 'utuado', n: 3, left: 64.9, top: 71.85, sz: 1.0 },
        ],
        north2: [
          { id: 'barceloneta', n: 2, left: 35.99, top: 25.23, sz: 0.9 },
          { id: 'florida', n: 1, left: 31.98, top: 52.59, sz: 1.0 },
          { id: 'ciales', n: 1, left: 49.54, top: 72.53, sz: 1.0 },
          { id: 'manati', n: 4, left: 53.37, top: 33.76, sz: 1.0 },
          { id: 'morovis', n: 2, left: 65.79, top: 59.0, sz: 1.0 },
          { id: 'vegabaja', n: 2, left: 68.23, top: 25.14, sz: 0.9 },
        ],
        north3: [
          { id: 'vegaalta', n: 1, left: 37.29, top: 41.41, sz: 1.0 },
          { id: 'dorado', n: 1, left: 51.08, top: 26.89, sz: 1.0 },
          { id: 'corozal', n: 1, left: 38.7, top: 66.89, sz: 1.0 },
          { id: 'naranjito', n: 1, left: 55.03, top: 77.58, sz: 1.0 },
          { id: 'toaalta', n: 1, left: 56.22, top: 52.64, sz: 1.0 },
          { id: 'toabaja', n: 1, left: 65.63, top: 29.28, sz: 1.0 },
        ],
        north4: [
          { id: 'bayamon', n: 9, left: 18.42, top: 63.06, sz: 1.0 },
          { id: 'catano', n: 3, left: 29.69, top: 28.29, sz: 1.0 },
          { id: 'guaynabo', n: 3, left: 38.64, top: 70.09, sz: 1.0 },
          { id: 'sanjuan', n: 21, left: 51.74, top: 36.45, sz: 1.0 },
          { id: 'trujilloalto', n: 1, left: 63.97, top: 71.88, sz: 1.0 },
          { id: 'carolina', n: 7, left: 75.81, top: 39.94, sz: 1.0 },
        ],
        south1: [
          { id: 'adjuntas', n: 1, left: 60.42, top: 34.59, sz: 1.0 },
          { id: 'penuelas', n: 1, left: 69.91, top: 60.59, sz: 1.0 },
          { id: 'guayanilla', n: 1, left: 55.21, top: 74.47, sz: 1.0 },
          { id: 'yauco', n: 2, left: 44.4, top: 54.22, sz: 1.0 },
          { id: 'guanica', n: 1, left: 34.08, top: 83.18, sz: 1.0 },
        ],
        south2: [
          { id: 'jayuya', n: 1, left: 36.04, top: 34.11, sz: 1.0 },
          { id: 'ponce', n: 13, left: 32.15, top: 74.38, sz: 1.0 },
          { id: 'juanadiaz', n: 3, left: 49.69, top: 75.96, sz: 1.0 },
          { id: 'villalba', n: 1, left: 53.46, top: 49.03, sz: 1.0 },
          { id: 'orocovis', n: 1, left: 66.37, top: 30.24, sz: 1.0 },
        ],
        south3: [
          { id: 'barranquitas', n: 2, left: 52.02, top: 27.33, sz: 0.8 },
          { id: 'comerio', n: 1, left: 65.17, top: 24.19, sz: 0.8 },
          { id: 'aibonito', n: 2, left: 59.73, top: 50.01, sz: 1.0 },
          { id: 'coamo', n: 2, left: 43.28, top: 60.36, sz: 1.0 },
          { id: 'santaisabel', n: 1, left: 35.68, top: 80.49, sz: 0.8 },
        ],
        south4: [
          { id: 'salinas', n: 1, left: 24.62, top: 67.68, sz: 1.0 },
          { id: 'cayey', n: 3, left: 43.19, top: 37.79, sz: 1.0 },
          { id: 'guayama', n: 7, left: 49.81, top: 69.39, sz: 1.0 },
          { id: 'arroyo', n: 1, left: 66.51, top: 73.83, sz: 1.0 },
          { id: 'patillas', n: 1, left: 79.96, top: 54.64, sz: 1.0 },
        ],
        east1: [
          { id: 'aguasbuenas', n: 1, left: 28.92, top: 28.83, sz: 1.0 },
          { id: 'caguas', n: 9, left: 46.8, top: 42.05, sz: 1.0 },
          { id: 'cidra', n: 2, left: 21.9, top: 60.1, sz: 1.0 },
          { id: 'juncos', n: 2, left: 77.78, top: 36.34, sz: 1.0 },
          { id: 'gurabo', n: 1, left: 62.04, top: 30.38, sz: 1.0 },
          { id: 'sanlorenzo', n: 1, left: 60.56, top: 71.25, sz: 1.0 },
        ],
        east2: [
          { id: 'canovanas', n: 1, left: 21.4, top: 61.06, sz: 1.0 },
          { id: 'loiza', n: 1, left: 20.77, top: 34.79, sz: 0.9 },
          { id: 'riogrande', n: 1, left: 42.4, top: 51.34, sz: 1.0 },
          { id: 'luquillo', n: 1, left: 61.3, top: 54.05, sz: 1.0 },
          { id: 'fajardo', n: 6, left: 78.36, top: 69.53, sz: 1.0 },
        ],
        east3: [
          { id: 'ceiba', n: 1, left: 68.93, top: 21.54, sz: 0.6 },
          { id: 'naguabo', n: 1, left: 56.26, top: 27.27, sz: 1.0 },
          { id: 'humacao', n: 7, left: 49.44, top: 55.51, sz: 1.0 },
          { id: 'laspiedras', n: 1, left: 37.32, top: 42.33, sz: 0.7 },
          { id: 'yabucoa', n: 2, left: 36.95, top: 70.28, sz: 1.0 },
          { id: 'maunabo', n: 1, left: 28.12, top: 84.95, sz: 0.7 },
        ],
        east4: [
          { id: 'vieques', n: 3, left: 45.19, top: 84.26, sz: 1.0 },
          { id: 'culebra', n: 2, left: 75.62, top: 18.65, sz: 0.7 },
        ],
      };
      const EXM = {};
      const regs = ['north', 'south', 'east', 'west'];
      const regName = { north: s.rgN, south: s.rgS, east: s.rgE, west: s.rgW };
      const regBase = { north: '#DCEBE6', south: '#EFE6D3', east: '#DFE7F1', west: '#E7E0F3' };
      const area = st.mapArea || '',
        sel = st.mapTown || '';
      const ai = AREAS.findIndex((x) => x[0] === area),
        reg = ai > -1 ? AREAS[ai][1] : '';
      const zoomTo = (a, town) => {
        clearTimeout(this._zt);
        this.setState({
          mapArea: a,
          mapTown: town || '',
          mapSettled: false,
          mapPan: { x: 0, y: 0 },
          mapDrag: false,
          mapFocus: '',
          mapZ: 1,
          mapE: null,
        });
        this._zt = setTimeout(() => this.setState({ mapSettled: true }), 760);
      };
      const firstArea = (r) => AREAS.filter((x) => x[1] === r)[0][0];
      const inReg = (r) => AREAS.filter((x) => x[1] === r);
      const towns = (r) => Object.keys(MUNI).filter((id) => MUNI[id][1] === r);
      const realIn = (id) => D.res.filter((x) => x.town === id);
      const nIn = (id) => realIn(id).length + (EXM[id] || []).length;
      const pan = st.mapPan || { x: 0, y: 0 },
        dragging = !!st.mapDrag;
      const vw = VIEWN[area || 'all'];
      const zm = area ? st.mapZ || 1 : 1,
        E = area && st.mapE ? st.mapE : [vw[1], vw[2]],
        es = vw[0] * zm,
        wheeling = !!st.mapWheel;
      out.mapTransform =
        'translate(' +
        (E[0] + pan.x).toFixed(2) +
        'px, ' +
        (E[1] + pan.y).toFixed(2) +
        'px) scale(' +
        es.toFixed(4) +
        ')';
      out.mapTrans = dragging
        ? 'none'
        : wheeling
          ? 'transform .18s ease-out'
          : 'transform .7s cubic-bezier(.3,.7,.2,1)';
      const clampE = (ex, ey, sc) => {
        const cx = Math.max(20, Math.min(1230, (300 - ex) / sc)),
          cy = Math.max(30, Math.min(390, (200 - ey) / sc));
        return [300 - cx * sc, 200 - cy * sc];
      };
      this._onWheel = (e) => {
        if (!e || !e.currentTarget) return;
        const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
        if (!dy) return;
        const zin = dy < 0;
        if (!area && !zin) {
          try {
            e.preventDefault();
          } catch (err) {
            /* ignore */
          }
          return;
        }
        if (area && zin) {
          try {
            e.preventDefault();
          } catch (err) {
            /* ignore */
          }
          return;
        }
        try {
          e.preventDefault();
        } catch (err) {
          /* ignore */
        }
        const now = Date.now();
        if (this._wheelLock && now < this._wheelLock) return;
        if (!this._wacc || now - this._wacc.t > 300) this._wacc = { v: 0, t: now };
        this._wacc.t = now;
        const step = (!area && zin) || (area && !zin && zm <= 1.001);
        if (step) {
          this._wacc.v += Math.abs(dy);
          if (this._wacc.v < 50) return;
          this._wacc.v = 0;
        }
        let r = null;
        try {
          r = e.currentTarget.getBoundingClientRect();
        } catch (err) {
          return;
        }
        const k = 600 / (r.width || 600),
          fx = (e.clientX - r.left) * k,
          fy = (e.clientY - r.top) * k;
        if (!area) {
          const wx = (fx - vw[1]) / vw[0],
            wy = (fy - vw[2]) / vw[0];
          let best = AREAS[0][0],
            bd = 1e9;
          AREAS.forEach((x) => {
            const c = AC[x[0]],
              d = (c[0] - wx) * (c[0] - wx) + (c[1] - wy) * (c[1] - wy);
            if (d < bd) {
              bd = d;
              best = x[0];
            }
          });
          this._wheelLock = now + 750;
          zoomTo(best);
          return;
        }
        const f = Math.max(0.8, Math.min(1.25, Math.exp(-dy * 0.0015)));
        let nz = zm * f;
        if (step) {
          this._wheelLock = now + 750;
          zoomTo('');
          return;
        }
        nz = Math.max(1, Math.min(2.5, nz));
        let ne = nz === 1 ? [vw[1], vw[2]] : [fx + (nz / zm) * (E[0] - fx), fy + (nz / zm) * (E[1] - fy)];
        if (nz > 1) ne = clampE(ne[0], ne[1], vw[0] * nz);
        clearTimeout(this._wt);
        this._wt = setTimeout(() => this.setState({ mapWheel: false }), 260);
        this.setState({ mapZ: nz, mapE: nz === 1 ? null : ne, mapWheel: true });
      };
      if (!this._mapRef)
        this._mapRef = (el) => {
          if (this._mapEl === el) return;
          const h =
            this._wheelH ||
            (this._wheelH = (ev) => {
              if (this._onWheel) this._onWheel(ev);
            });
          try {
            if (this._mapEl) this._mapEl.removeEventListener('wheel', h);
          } catch (err) {
            /* ignore */
          }
          this._mapEl = el;
          try {
            if (el) el.addEventListener('wheel', h, { passive: false });
          } catch (err) {
            /* ignore */
          }
        };
      out.mapRef = this._mapRef;
      out.mapCursor = area ? (dragging ? 'grabbing' : 'grab') : 'default';
      out.mapTouch = area ? 'none' : 'auto';
      const focus = st.mapFocus || area;
      const nearest = (px, py) => {
        const cx = (300 - E[0] - px) / es,
          cy = (200 - E[1] - py) / es;
        let best = area,
          bd = 1e9;
        AREAS.forEach((x) => {
          const c = AC[x[0]],
            d = (c[0] - cx) * (c[0] - cx) + (c[1] - cy) * (c[1] - cy);
          if (d < bd) {
            bd = d;
            best = x[0];
          }
        });
        return best;
      };
      out.mapDown = (e) => {
        if (!area) return;
        let w = 600;
        try {
          w = e.currentTarget.getBoundingClientRect().width || 600;
        } catch (err) {
          /* ignore */
        }
        this._drag = {
          x: e.clientX,
          y: e.clientY,
          k: 600 / w,
          moved: false,
          base: pan,
          el: e.currentTarget,
          pid: e.pointerId,
        };
      };
      out.mapMove = (e) => {
        const d = this._drag;
        if (!d) return;
        const dx = (e.clientX - d.x) * d.k,
          dy = (e.clientY - d.y) * d.k;
        if (!d.moved && Math.abs(dx) + Math.abs(dy) < 6) return;
        if (!d.moved) {
          try {
            d.el.setPointerCapture(d.pid);
          } catch (err) {
            /* ignore */
          }
          try {
            const mv = (ev) => out.mapMove(ev),
              up = () => {
                window.removeEventListener('pointermove', mv);
                window.removeEventListener('pointerup', up);
                window.removeEventListener('pointercancel', up);
                out.mapUp();
              };
            window.addEventListener('pointermove', mv);
            window.addEventListener('pointerup', up);
            window.addEventListener('pointercancel', up);
          } catch (err) {
            /* ignore */
          }
        }
        d.moved = true;
        d.pan = { x: d.base.x + dx, y: d.base.y + dy };
        if (this._raf) return;
        const run = () => {
          this._raf = null;
          const p = this._drag && this._drag.pan;
          if (!p) return;
          this.setState({ mapPan: p, mapDrag: true, mapFocus: nearest(p.x, p.y) });
        };
        try {
          this._raf = requestAnimationFrame(run);
        } catch (err) {
          run();
        }
      };
      out.mapUp = () => {
        const d = this._drag;
        this._drag = null;
        if (!d || !d.moved) return;
        this._justDragged = true;
        setTimeout(() => {
          this._justDragged = false;
        }, 50);
        if (zm > 1.001) {
          this.setState({
            mapE: clampE(E[0] + d.pan.x, E[1] + d.pan.y, es),
            mapPan: { x: 0, y: 0 },
            mapDrag: false,
            mapFocus: '',
          });
          return;
        }
        const to = nearest(d.pan.x, d.pan.y);
        if (to === area) this.setState({ mapPan: { x: 0, y: 0 }, mapDrag: false, mapFocus: '' });
        else {
          clearTimeout(this._zt);
          this.setState({
            mapArea: to,
            mapTown: '',
            mapPan: { x: 0, y: 0 },
            mapDrag: false,
            mapFocus: '',
            mapSettled: false,
          });
          this._zt = setTimeout(() => this.setState({ mapSettled: true }), 760);
        }
      };
      out.mapZoomed = !!area;
      out.mapLabDelay = st.mapSettled === false ? '.5s' : '0s';
      out.mapShowAll = () => zoomTo('');
      out.mapLab = { all: area ? '0' : '1' };
      out.mapArea = {};
      const freg = focus ? AREAS.filter((x) => x[0] === focus)[0][1] : '';
      AREAS.forEach((x) => {
        out.mapLab[x[0]] = x[0] === focus ? '1' : '0';
        out.mapArea[x[0]] = !area
          ? regBase[x[1]]
          : x[0] === focus
            ? '#FFFFFF'
            : x[1] === freg
              ? '#F1F4F3'
              : '#E3E8E6';
      });
      if (ai > -1) {
        const list = inReg(reg),
          k = list.findIndex((x) => x[0] === area);
        out.mapAreaLabel = this.fmt(s.areaLabel, { r: regName[reg], i: k + 1, n: list.length });
      } else out.mapAreaLabel = '';
      out.mapPrev = () => zoomTo(AREAS[(ai - 1 + AREAS.length) % AREAS.length][0]);
      out.mapNext = () => zoomTo(AREAS[(ai + 1) % AREAS.length][0]);
      out.mapReg = {};
      regs.forEach((r) => {
        const on = reg === r;
        out.mapReg[r] = {
          name: regName[r],
          count: this.fmt(s.regTownsN, { n: towns(r).length }),
          stroke: !reg ? '#FFFFFF' : on ? '#0B6475' : '#CBD5D2',
          sw: !reg ? '1.2' : on ? '1.6' : '1',
          pe: 'auto',
          active: on ? 'true' : 'false',
        };
      });
      out.mapMuni = {};
      Object.keys(MUNI).forEach((id) => {
        const r = MUNI[id][1];
        out.mapMuni[id] = () => {
          if (this._justDragged) return;
          if (!area) zoomTo(AREA_OF[id]);
          else if (area !== AREA_OF[id]) zoomTo(AREA_OF[id]);
        };
      });
      out.mapSelPts = sel && SHAPE[sel] ? SHAPE[sel] : '0,0';
      out.mapPins =
        !area || st.mapSettled === false || dragging || wheeling
          ? []
          : PINS[area]
              .filter((p) => {
                const x = E[0] + zm * (p.left * 6 - vw[1]),
                  y = E[1] + zm * (p.top * 4 - vw[2]);
                return x > 8 && x < 592 && y > 30 && y < 398;
              })
              .map((p, k) => {
                const on = sel === p.id,
                  sz = p.sz;
                return {
                  w: 48 * sz + 'px',
                  h: 58 * sz + 'px',
                  wn: 48 * sz,
                  hn: 58 * sz,
                  mt: -55 * sz + 'px',
                  ml: -24 * sz + 'px',
                  tt: 10 * sz + 'px',
                  fs: Math.round(17 * sz) + 'px',
                  lh: 22 * sz + 'px',
                  left: ((E[0] + zm * (p.left * 6 - vw[1])) / 6).toFixed(3) + '%',
                  top: ((E[1] + zm * (p.top * 4 - vw[2])) / 4).toFixed(3) + '%',
                  n: nIn(p.id) || '',
                  on: on ? 'true' : 'false',
                  fill: on ? '#0B6475' : nIn(p.id) ? '#F0A81C' : '#FFFFFF',
                  fg: on ? '#FFFFFF' : '#1B1300',
                  delay: Math.min(k * 0.025, 0.4) + 's',
                  aria: this.fmt(s.mapPinAria, { t: MUNI[p.id][0], n: nIn(p.id) }),
                  pick: () => {
                    if (this._justDragged) return;
                    this.setState({ mapTown: on ? '' : p.id });
                  },
                };
              });
      out.regButtons = regs.map((r) => ({
        name: regName[r],
        count: this.fmt(s.regTownsN, { n: towns(r).length }),
        pick: () => zoomTo(firstArea(r)),
      }));
      out.regNone = !area;
      out.regHas = !!area && !sel;
      out.mapHas = !!area && !!sel;
      const aTowns = ai > -1 ? AREAS[ai][2].slice() : [];
      const nPlaces = aTowns.reduce((a, id) => a + nIn(id), 0);
      out.rg = !area
        ? { name: '', lead: '', townsTitle: '', towns: [] }
        : {
            name: out.mapAreaLabel,
            lead: this.fmt(nPlaces === 1 ? s.regLead1 : s.regLead, { n: nPlaces }),
            townsTitle: this.fmt(s.areaTownsTitle, { n: aTowns.length }),
            towns: aTowns
              .sort((a, b) => MUNI[a][0].localeCompare(MUNI[b][0], 'es'))
              .map((id) => {
                const has = nIn(id) > 0;
                return {
                  name: MUNI[id][0],
                  count: has ? String(nIn(id)) : '',
                  hasCount: has,
                  pick: () => this.setState({ mapTown: id }),
                  bg: '#FFFFFF',
                  fg: '#10262E',
                  border: '#C9D6D4',
                  weight: '700',
                };
              }),
          };
      const here = sel
        ? realIn(sel).sort(
            (x, y) =>
              this.L(D.catById[x.cat].name).localeCompare(this.L(D.catById[y.cat].name), lang) ||
              this.L(x.name).localeCompare(this.L(y.name), lang),
          )
        : [];
      const exs = sel ? EXM[sel] || [] : [];
      const tn = sel ? MUNI[sel][0] : '';
      out.mapHeading = sel
        ? this.fmt(here.length + exs.length === 1 ? s.mapPlace1 : s.mapPlaces, {
            n: here.length + exs.length,
            t: tn,
          })
        : '';
      out.mapList = here.map((x) => ({
        name: this.L(x.name),
        catName: this.L(D.catById[x.cat].name),
        icon: this.icon(x.cat),
        color: this.catColor(x.cat),
        tint: this.catTint(x.cat),
        open: () => this.go('detail', x.id),
      }));
      out.mapEx = exs.map((x) => ({
        name: this.L(x.name),
        summary: this.L(x.summary),
        town: tn,
        catName: this.L(D.catById[x.cat].name),
        icon: this.icon(x.cat),
        color: this.catColor(x.cat),
        tint: this.catTint(x.cat),
      }));
      out.mapHasReal = here.length > 0;
      out.mapHasEx = exs.length > 0;
      out.mapEmpty = sel && !here.length && !exs.length;
      out.mapEmptyText = this.fmt(s.mapEmptyT, { t: tn });
      const islandN = D.res.filter((x) => x.town === 'islandwide').length;
      out.mapIslandText = this.fmt(s.mapIsland, { n: islandN });
      out.mapSeeAll = () => {
        this.setState({
          f: Object.assign({}, f, { q: '', cats: [], town: reg || '' }),
          searched: true,
          homeQ: '',
          loading: true,
        });
        busy();
        try {
          window.scrollTo(0, 0);
        } catch (e) {
          /* ignore */
        }
      };
      out.mapClear = () => this.setState({ mapTown: '' });
    }
    out.tryList = s.tryTerms.map((w) => ({ label: w, go: () => searchTo(w) }));
    out.loading = !!st.loading;
    out.skeleton = [0, 1, 2].map((k) => ({ border: k ? '1px solid #DCE5E3' : '0' }));
    out.homeTowns = D.towns.map((t) => ({
      name: t.name,
      count: count(D.res.filter((r) => r.town === t.id).length),
      go: () => {
        this.setState({ f: Object.assign({}, f, { q: '', cats: [], town: t.id }) });
        this.go('directory');
      },
    }));
    out.weekEvents = this.allOcc(7)
      .slice(0, 4)
      .map((o, i) => this.evRow(o, i));
    const realAll = D.res.filter((r) => r.real);
    const pickOrder = [
      'costa-salud-aguada',
      'casa-peregrino',
      'ajc-noroeste',
      'migrant-health-isabela',
      'servicios-legales-aguadilla',
      'costa-salud-rincon',
    ];
    out.realPlaces = pickOrder
      .map((id) => realAll.filter((r) => r.id === id)[0])
      .filter(Boolean)
      .map((r) => ({
        name: this.L(r.name),
        summary: this.L(r.summary),
        town: this.townName(r.town),
        catName: this.L(D.catById[r.cat].name),
        catColor: this.catColor(r.cat),
        icon: this.icon(r.cat),
        tint: this.catTint(r.cat),
        phone: r.phone,
        maps: r.maps,
        mapsAria: this.fmt(s.mapsAria, { x: this.L(r.name) }),
        open: () => this.go('detail', r.id),
      }));
    out.seeAllReal = this.fmt(s.seeAllReal, { n: realAll.length + 1 });
    out.goReal = () => {
      this.setState({ f: Object.assign({}, f, { q: '', cats: [], town: '', real: true }) });
      this.go('directory');
    };
  },
});
