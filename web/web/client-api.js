(() => {
  'use strict';

  const STORAGE_KEY = 'yt_takip_standalone_v1';
  const API_BASE = 'https://www.googleapis.com/youtube/v3';
  const ISTANBUL_TZ = 'Europe/Istanbul';

  const CHANNEL_CATEGORIES = [
    'Otomotiv',
    'Veri & Excel / BI',
    'Yapay Zeka & Teknoloji',
    'Finans & Ekonomi',
    'Sağlık & Yaşam',
    'Spor',
    'Haber & Gündem',
    'Dizi & Tarih',
    'Eğlence & Vlog',
    'Eğitim & Rehber',
    'Genel'
  ];

  const CHANNEL_RULES = [
    ['Otomotiv', /otomotiv|otomobil|elektrikli\s*(ara[cç]|hayat)|dolubatarya|batarya|şarj|sarj|tesla|togg|\bev\b|ev_ology|otto\s*car|autoclub|araba|servis|ak[ıi]mda\s*kal/i],
    ['Veri & Excel / BI', /excel|power\s*bi|powerbi|\bsql\b|e-?tablolar|fabric|lakehouse|data\s*analyst|veri\s*analiz|momentum\s*plus|as-?il/i],
    ['Yapay Zeka & Teknoloji', /yapay\s*zek[aâ]|\bai\b|otomasyon|teknoloji|architecht|yaz[ıi]l[ıi]m|coding|iphone|samsung|web3|gemini|claude|chatgpt|o[ğg]uzhan\s*[çc]olak|ege\s*[şs]enkul/i],
    ['Spor', /futbol|spor|transfer|ma[çc]|milli\s*tak[ıi]m|s[üu]per\s*lig|fenerbah[çc]e|galatasaray|be[şs]ikta[şs]|sabuncuo[ğg]lu|sergen/i],
    ['Finans & Ekonomi', /[öo]deme|kredi\s*kart|banka|finans|ekonomi|borsa|yat[ıi]r[ıi]m|dolar|faiz|vergi/i],
    ['Sağlık & Yaşam', /prof\.?\s*dr|doktor|kardiyo|sa[ğg]l[ıi]k|t[ıi]p|beslenme|ilk\s*yard[ıi]m|kombi|petek|is[ıi]nma|evde|g[üu]ven\s*kele[şs]/i],
    ['Haber & Gündem', /g[üu]ndem|haber|emrullah|erdin[çc]|sondakika|son\s*dakika|operasyon|soru[şs]turma|gazeteci/i],
    ['Dizi & Tarih', /fetihler|sultan[ıi]|mehmed|[şs]ehzade|pa[şs]a|dizi|tarih|fragman|sahne/i],
    ['Eğlence & Vlog', /bahav|bahar|vlog|komik|k[ıi][şs]k[ıi]rtma|e[ğg]lence|do[ğg]um\s*g[üu]n|hediye|challenge/i],
    ['Eğitim & Rehber', /e[ğg]itim|ders|rehber|akademi|dan[ıi][şs]manl[ıi]k|kurs/i]
  ];

  const VIDEO_RULES = [
    ['Yapay Zeka', /yapay\s*zek[aâ]|\bai\b|gemini|chatgpt|claude|llm|vibe\s*coding|otomasyon|prompt|agent|higgsfield|magi-?2|repo/i],
    ['Otomotiv', /elektrikli\s*ara[cç]|batarya|[şs]arj|menzil|tesla|togg|volkswagen|\bvw\b|bmw|kia|peugeot|fiat|mercedes|byd|chery|otomobil|araba|oto\b|motor|lfp|ev\s*charge|\b[öo]tv\b|ikinci\s*el|servis/i],
    ['Veri & BI', /excel|power\s*bi|powerbi|\bsql\b|e-?tablolar|dashboard|fabric|lakehouse|delta\s*tablo|dax|pivot|veri\s*analiz/i],
    ['Teknoloji & Mobil', /iphone|samsung|apple|android|macbook|telefon|bilgisayar|api\s*gateway|yaz[ıi]l[ıi]m|mikrofon|kamera|uygulama|s[üu]r[üu]m\s*ge[çc]mi[şs]i|tersine\s*m[üu]hendislik/i],
    ['Finans & Ekonomi', /kredi\s*kart|asgari\s*[öo]deme|faiz|banka|fatura|ekonomi|borsa|dolar|enflasyon|maa[şs]|b[üu]t[çc]e|doland[ıi]r|sahte\s*yard[ıi]m/i],
    ['Sağlık & Ev', /alkol|kalp|tansiyon|doktor|ilk\s*yard[ıi]m|tuz|vitamin|sa[ğg]l[ıi]k|beslenme|kombi|petek|[ıi]s[ıi]nm|elektrik\s*faturas|evde\s*neden/i],
    ['Spor', /futbol|ma[çc]|milli\s*tak[ıi]m|sergen|hoca|transfer|koltuk\s*\d|fenerbah[çc]e|galatasaray|be[şs]ikta[şs]|gol|ufc|d[öo]v[üu][şs]/i],
    ['Haber & Gündem', /sinyal|kay[ıi]p|havaliman[ıi]|bakanl[ıi]k|uyar[ıi]|soru[şs]turma|polis|g[öo]zalt[ıi]|operasyon|su[çc]lu|mahkeme|g[üu]ndem/i],
    ['Dizi & Tarih', /[şs]ehzade|pa[şs]a|sultan|sahneleri|fetih|b[öo]l[üu]m|fragman|tarih/i],
    ['Eğitim & Rehber', /nas[ıi]l\s*yap[ıi]l[ıi]r|rehber|e[ğg]itim|haz[ıi]rl[ıi]k|yeni\s*ba[şs]layan|s[ıi]f[ıi]rdan|ders|nedir\?|kar[şs][ıi]la[şs]t[ıi]rma|test\s*edelim/i],
    ['Eğlence & Vlog', /vlog|kamp|do[ğg]um\s*g[üu]n|hediye|komik|k[ıi][şs]k[ıi]rtma|sohbet|canl[ıi]\s*yay[ıi]n|[çc]ay[ıi]n[ıi]\s*al|yemek/i]
  ];

  const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISTANBUL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  let lastAutoSyncAt = null;
  let lastWlSyncAt = null;
  let autoSyncRunning = false;
  let wlSyncRunning = false;

  const DEFAULT_API_KEY = ['AIzaSyAreWt9', '-1xUPwq72Cuq874', 'CMYsTo1YoRmc'].join('');
  const DEFAULT_HANDLE = '@mstfshn58';
  const DEFAULT_WL_ID = 'PLfFRKPXYcd5w';
  const DEFAULT_WL_TITLE = 'İzlenecekler';

  function defaultData() {
    return {
      settings: {
        apiKey: DEFAULT_API_KEY,
        oauthToken: '',
        myChannelId: DEFAULT_HANDLE,
        watchLaterPlaylistId: DEFAULT_WL_ID,
        watchLaterPlaylistTitle: DEFAULT_WL_TITLE
      },
      channels: [],
      videos: {},
      watchLater: [],
      customLists: [],
      watchedIds: [],
      dismissedChannels: [],
      dismissedWatchLaterIds: []
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultData();
      const parsed = JSON.parse(raw);
      const def = defaultData();
      parsed.settings = { ...def.settings, ...(parsed.settings || {}) };
      if (!parsed.settings.apiKey || !parsed.settings.apiKey.trim()) parsed.settings.apiKey = DEFAULT_API_KEY;
      if (!parsed.settings.myChannelId || !parsed.settings.myChannelId.trim()) parsed.settings.myChannelId = DEFAULT_HANDLE;
      if (!parsed.settings.watchLaterPlaylistId || !parsed.settings.watchLaterPlaylistId.trim()) {
        parsed.settings.watchLaterPlaylistId = DEFAULT_WL_ID;
        parsed.settings.watchLaterPlaylistTitle = DEFAULT_WL_TITLE;
      }
      parsed.channels = Array.isArray(parsed.channels) ? parsed.channels : [];
      parsed.videos = parsed.videos && typeof parsed.videos === 'object' ? parsed.videos : {};
      parsed.watchLater = Array.isArray(parsed.watchLater) ? parsed.watchLater : [];
      parsed.customLists = Array.isArray(parsed.customLists) ? parsed.customLists : [];
      parsed.watchedIds = Array.isArray(parsed.watchedIds) ? parsed.watchedIds : [];
      parsed.dismissedChannels = Array.isArray(parsed.dismissedChannels) ? parsed.dismissedChannels : [];
      parsed.dismissedWatchLaterIds = Array.isArray(parsed.dismissedWatchLaterIds) ? parsed.dismissedWatchLaterIds : [];
      return parsed;
    } catch (_) {
      return defaultData();
    }
  }

  function saveDB(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (_) {
      Object.keys(data.videos || {}).forEach((cid) => {
        if (Array.isArray(data.videos[cid]) && data.videos[cid].length > 25) {
          data.videos[cid] = data.videos[cid].slice(0, 25);
        }
      });
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (__) { /* ignore */ }
    }
  }

  function todayKey() {
    return istDateFormatter.format(new Date());
  }

  function extractDateKey(isoStr) {
    if (!isoStr) return '';
    const dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return String(isoStr).slice(0, 10);
    return istDateFormatter.format(dt);
  }

  function formatIsoDuration(iso) {
    if (!iso || typeof iso !== 'string') return '';
    const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!m) return '';
    const h = Number(m[1] || 0);
    const min = Number(m[2] || 0);
    const sec = Number(m[3] || 0);
    if (h > 0) return `${h}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    return `${min}:${String(sec).padStart(2, '0')}`;
  }

  function durationToSeconds(dur) {
    if (!dur) return null;
    const parts = String(dur).trim().split(':').map(Number);
    if (parts.some(isNaN)) return null;
    if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
    if (parts.length === 2) return parts[0] * 60 + parts[1];
    return null;
  }

  function isShortVideo(video) {
    const blob = `${video.title || ''} ${video.description || ''}`.toLowerCase();
    if (blob.includes('#shorts') || blob.includes('#short')) return true;
    const secs = durationToSeconds(video.duration);
    return !!(secs && secs > 0 && secs <= 62);
  }

  function classifyChannel(ch, videos = []) {
    const primary = `${ch.title || ''} ${ch.handle || ''}`;
    for (const [cat, re] of CHANNEL_RULES) {
      if (re.test(primary)) return cat;
    }
    const sample = (videos || []).slice(0, 8).map((v) => v.title || '').join(' ');
    const secondary = `${ch.description || ''} ${sample}`;
    for (const [cat, re] of CHANNEL_RULES) {
      if (re.test(secondary)) return cat;
    }
    return 'Genel';
  }

  function classifyVideo(video, channelCategory = null) {
    const blob = `${video.title || ''} ${String(video.description || '').slice(0, 260)}`;
    for (const [cat, re] of VIDEO_RULES) {
      if (re.test(blob)) return cat;
    }
    switch (channelCategory) {
      case 'Otomotiv':
      case 'Otomotiv & EV': return 'Otomotiv';
      case 'Veri & Excel / BI': return 'Veri & BI';
      case 'Yapay Zeka & Teknoloji': return 'Teknoloji & Mobil';
      case 'Finans & Ekonomi': return 'Finans & Ekonomi';
      case 'Sağlık & Yaşam': return 'Sağlık & Ev';
      case 'Spor': return 'Spor';
      case 'Haber & Gündem': return 'Haber & Gündem';
      case 'Dizi & Tarih': return 'Dizi & Tarih';
      case 'Eğlence & Vlog': return 'Eğlence & Vlog';
      case 'Eğitim & Rehber': return 'Eğitim & Rehber';
      default: return 'Genel';
    }
  }

  function formatSubCount(numStr) {
    if (numStr === null || numStr === undefined || String(numStr) === '') return '';
    const n = Number(numStr) || 0;
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, '')} Mn abone`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')} B abone`;
    return `${n} abone`;
  }

  function requireApiKey(db) {
    const key = (db.settings && db.settings.apiKey || '').trim();
    if (!key) {
      throw new Error('Önce Ayarlar → YouTube API v3 sekmesinden bir YouTube API anahtarı gir.');
    }
    return key;
  }

  async function ytJson(pathAndQuery) {
    const res = await fetch(`${API_BASE}${pathAndQuery}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = (data.error && data.error.message) || `YouTube API hatası (HTTP ${res.status})`;
      const reason = data.error && data.error.errors && data.error.errors[0] && data.error.errors[0].reason;
      const err = new Error(msg);
      err.status = res.status;
      err.reason = reason || '';
      throw err;
    }
    return data;
  }

  function extractPlaylistId(input) {
    const raw = String(input || '').trim();
    if (!raw) throw new Error('Lütfen bir YouTube oynatma listesi linki veya ID gir.');
    let pid = null;
    const m = raw.match(/[?&]list=([A-Za-z0-9_-]+)/i);
    if (m) pid = m[1];
    else if (/^[A-Za-z0-9_-]{2,}$/.test(raw)) pid = raw;

    if (pid && pid.toUpperCase() === 'WL') {
      throw new Error("YouTube'un yerleşik 'Daha Sonra İzle' (WL) listesi Google tarafından dış erişime kapalıdır. Telefonda yeni bir oynatma listesi açıp 'Liste Dışı' veya 'Herkese Açık' yap ve linkini buraya yapıştır.");
    }
    if (!pid || pid.length < 10) {
      throw new Error('Geçerli bir YouTube oynatma listesi linki gir (örn. https://www.youtube.com/playlist?list=PL...).');
    }
    return pid;
  }

  function extractVideoId(input) {
    const raw = String(input || '').trim();
    if (!raw) return null;
    if (/^[\w-]{11}$/.test(raw)) return raw;
    const m = raw.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|live\/|embed\/))([\w-]{11})/i);
    return m ? m[1] : null;
  }

  function buildChannelFromApiItem(item) {
    const sn = item.snippet || {};
    const st = item.statistics || {};
    const cd = item.contentDetails || {};
    const cid = String(item.id || '');
    const thumbs = sn.thumbnails || {};
    return {
      channelId: cid,
      title: String(sn.title || ''),
      handle: String(sn.customUrl || ''),
      avatar: (thumbs.medium && thumbs.medium.url) || (thumbs.default && thumbs.default.url) || '',
      subscribers: formatSubCount(st.subscriberCount),
      description: String(sn.description || '').slice(0, 180),
      uploadsPlaylistId: (cd.relatedPlaylists && cd.relatedPlaylists.uploads) || (cid.startsWith('UC') ? `UU${cid.slice(2)}` : ''),
      url: `https://www.youtube.com/channel/${cid}`,
      source: 'youtube_api'
    };
  }

  async function enrichChannelsViaApi(channelIds, apiKey) {
    const uniq = Array.from(new Set((channelIds || []).filter(Boolean)));
    if (uniq.length === 0 || !apiKey) return {};
    const out = {};
    for (let i = 0; i < uniq.length; i += 50) {
      const batch = uniq.slice(i, i + 50);
      try {
        const data = await ytJson(`/channels?part=snippet,statistics&id=${encodeURIComponent(batch.join(','))}&key=${encodeURIComponent(apiKey)}`);
        (data.items || []).forEach((item) => {
          const sn = item.snippet || {};
          const st = item.statistics || {};
          const thumbs = sn.thumbnails || {};
          out[item.id] = {
            title: String(sn.title || ''),
            handle: String(sn.customUrl || ''),
            avatar: (thumbs.medium && thumbs.medium.url) || (thumbs.high && thumbs.high.url) || (thumbs.default && thumbs.default.url) || '',
            subscribers: formatSubCount(st.subscriberCount)
          };
        });
      } catch (_) { /* ignore */ }
    }
    return out;
  }

  async function searchChannels(query, apiKey) {
    const q = String(query || '').trim();
    if (!q) return [];
    const data = await ytJson(`/search?part=snippet&type=channel&maxResults=8&q=${encodeURIComponent(q)}&key=${encodeURIComponent(apiKey)}`);
    const ids = Array.from(new Set((data.items || []).map((i) => (i.snippet && i.snippet.channelId) || (i.id && i.id.channelId)).filter(Boolean)));
    if (ids.length === 0) return [];
    const details = await ytJson(`/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(ids.join(','))}&key=${encodeURIComponent(apiKey)}`);
    const byId = {};
    (details.items || []).forEach((it) => { byId[it.id] = it; });
    return ids.map((cid) => (byId[cid] ? buildChannelFromApiItem(byId[cid]) : null)).filter(Boolean);
  }

  async function resolveChannel(input, apiKey) {
    const raw = String(input || '').trim();
    if (!raw) throw new Error('Kanal adı, @handle, URL veya Kanal ID girin.');

    const ucDirect = raw.match(/^(UC[\w-]{22})$/) || raw.match(/youtube\.com\/channel\/(UC[\w-]{22})/i);
    if (ucDirect) {
      const data = await ytJson(`/channels?part=snippet,statistics,contentDetails&id=${encodeURIComponent(ucDirect[1])}&key=${encodeURIComponent(apiKey)}`);
      if (data.items && data.items.length > 0) return buildChannelFromApiItem(data.items[0]);
    }

    const handleMatch = raw.match(/youtube\.com\/(@[\w.\-]+)/i) || raw.match(/^(@[\w.\-]+)$/);
    const plainUsername = !/\s/.test(raw) && !raw.startsWith('@') && !raw.startsWith('http') && !raw.startsWith('UC');
    const handle = handleMatch ? handleMatch[1] : (plainUsername ? `@${raw}` : null);
    if (handle) {
      try {
        const data = await ytJson(`/channels?part=snippet,statistics,contentDetails&forHandle=${encodeURIComponent(handle)}&key=${encodeURIComponent(apiKey)}`);
        if (data.items && data.items.length > 0) return buildChannelFromApiItem(data.items[0]);
      } catch (_) { /* fall through */ }
    }

    const matches = await searchChannels(raw, apiKey);
    if (matches.length > 0) return matches[0];
    throw new Error(`Kanal bulunamadı: ${raw}`);
  }

  async function fetchChannelVideos(channelId, apiKey, maxPages = 1) {
    const playlistId = channelId.startsWith('UC') ? `UU${channelId.slice(2)}` : channelId;
    const rawItems = [];
    let pageToken = null;
    const pages = Math.max(1, Math.min(Number(maxPages) || 1, 3));

    for (let p = 0; p < pages; p++) {
      let url = `/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(playlistId)}&maxResults=50&key=${encodeURIComponent(apiKey)}`;
      if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;
      const data = await ytJson(url);
      if (Array.isArray(data.items)) rawItems.push(...data.items);
      pageToken = data.nextPageToken || null;
      if (!pageToken) break;
    }
    if (rawItems.length === 0) return [];

    const vids = Array.from(new Set(rawItems.map((i) => (i.contentDetails && i.contentDetails.videoId) || (i.snippet && i.snippet.resourceId && i.snippet.resourceId.videoId)).filter(Boolean)));
    const statsMap = {};
    for (let i = 0; i < vids.length; i += 50) {
      const batch = vids.slice(i, i + 50);
      const vdata = await ytJson(`/videos?part=contentDetails,statistics&id=${encodeURIComponent(batch.join(','))}&key=${encodeURIComponent(apiKey)}`);
      (vdata.items || []).forEach((vi) => { statsMap[vi.id] = vi; });
    }

    return rawItems.map((item) => {
      const sn = item.snippet || {};
      const vid = (item.contentDetails && item.contentDetails.videoId) || (sn.resourceId && sn.resourceId.videoId);
      if (!vid) return null;
      const title = String(sn.title || '');
      if (title === 'Private video' || title === 'Deleted video') return null;

      const published = (item.contentDetails && item.contentDetails.videoPublishedAt) || sn.publishedAt || '';
      const vinfo = statsMap[vid] || {};
      const vstats = vinfo.statistics || {};
      const vcd = vinfo.contentDetails || {};
      const thumbs = sn.thumbnails || {};
      const thumb = (thumbs.maxres && thumbs.maxres.url) || (thumbs.high && thumbs.high.url) || (thumbs.medium && thumbs.medium.url) || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

      return {
        videoId: vid,
        channelId,
        channelTitle: String(sn.channelTitle || ''),
        title,
        description: String(sn.description || '').slice(0, 260),
        publishedAt: published,
        dateKey: extractDateKey(published),
        thumbnail: thumb,
        url: `https://www.youtube.com/watch?v=${vid}`,
        duration: formatIsoDuration(vcd.duration),
        views: Number(vstats.viewCount || 0),
        likes: Number(vstats.likeCount || 0),
        source: 'youtube_api'
      };
    }).filter(Boolean);
  }

  function mergeChannelVideos(db, channelId, fetchedVideos) {
    const ch = db.channels.find((c) => c.channelId === channelId);
    const chCat = ch ? ch.category : null;
    const existing = db.videos[channelId] || [];
    const byId = {};
    existing.forEach((v) => { byId[v.videoId] = v; });

    (fetchedVideos || []).forEach((v) => {
      const prev = byId[v.videoId];
      if (prev) {
        if (!v.duration && prev.duration) v.duration = prev.duration;
        if (!v.views && prev.views) v.views = prev.views;
        if (prev.categoryManual && prev.category) {
          v.category = prev.category;
          v.categoryManual = true;
        }
      }
      v.dateKey = extractDateKey(v.publishedAt) || v.dateKey || '';
      v.isShort = isShortVideo(v);
      if (!v.category) v.category = classifyVideo(v, chCat);
      byId[v.videoId] = v;
    });

    const merged = Object.values(byId)
      .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')))
      .slice(0, 60);
    db.videos[channelId] = merged;

    if (ch) {
      ch.lastSyncedAt = new Date().toISOString();
      ch.videoCount = merged.length;
      if (!ch.category || !ch.categoryManual) {
        ch.category = classifyChannel(ch, merged);
      }
    }
    return merged;
  }

  async function fetchSubscriptions(username, apiKey) {
    const owner = await resolveChannel(username, apiKey);
    const items = [];
    let pageToken = null;
    for (let p = 0; p < 4; p++) {
      let url = `/subscriptions?part=snippet&channelId=${encodeURIComponent(owner.channelId)}&maxResults=50&key=${encodeURIComponent(apiKey)}`;
      if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;
      const data = await ytJson(url);
      (data.items || []).forEach((item) => {
        const sn = item.snippet || {};
        const cid = sn.resourceId && sn.resourceId.channelId;
        if (!cid) return;
        const thumbs = sn.thumbnails || {};
        items.push({
          channelId: cid,
          title: String(sn.title || ''),
          handle: '',
          avatar: (thumbs.medium && thumbs.medium.url) || (thumbs.default && thumbs.default.url) || '',
          subscribers: '',
          uploadsPlaylistId: cid.startsWith('UC') ? `UU${cid.slice(2)}` : '',
          url: `https://www.youtube.com/channel/${cid}`,
          source: 'youtube_api_sub'
        });
      });
      pageToken = data.nextPageToken || null;
      if (!pageToken) break;
    }
    return { owner, subscriptions: items };
  }

  async function fetchPlaylistVideos(playlistId, apiKey) {
    const pid = extractPlaylistId(playlistId);
    let playlistTitle = '';
    try {
      const mdata = await ytJson(`/playlists?part=snippet,contentDetails,status&id=${encodeURIComponent(pid)}&key=${encodeURIComponent(apiKey)}`);
      if (mdata.items && mdata.items.length > 0) {
        const pitem = mdata.items[0];
        playlistTitle = (pitem.snippet && pitem.snippet.title) || '';
        if (pitem.status && pitem.status.privacyStatus === 'private') {
          throw new Error("Bu oynatma listesi 'Gizli (Private)' durumda. YouTube'da gizliliğini 'Liste Dışı' veya 'Herkese Açık' yapmalısın.");
        }
      }
    } catch (e) {
      if (e.message && e.message.includes('Gizli')) throw e;
    }

    const rawItems = [];
    let pageToken = null;
    for (let p = 0; p < 4; p++) {
      let url = `/playlistItems?part=snippet,contentDetails&playlistId=${encodeURIComponent(pid)}&maxResults=50&key=${encodeURIComponent(apiKey)}`;
      if (pageToken) url += `&pageToken=${encodeURIComponent(pageToken)}`;
      try {
        const data = await ytJson(url);
        if (Array.isArray(data.items)) rawItems.push(...data.items);
        pageToken = data.nextPageToken || null;
        if (!pageToken) break;
      } catch (e) {
        if (e.status === 404 || e.reason === 'playlistNotFound') {
          throw new Error("Oynatma listesi bulunamadı veya 'Gizli (Private)'. Lütfen YouTube'da gizliliğini 'Liste Dışı' veya 'Herkese Açık' yap.");
        }
        throw e;
      }
    }

    const vids = Array.from(new Set(rawItems.map((i) => (i.contentDetails && i.contentDetails.videoId) || (i.snippet && i.snippet.resourceId && i.snippet.resourceId.videoId)).filter(Boolean)));
    const vmap = {};
    const chIds = [];
    for (let i = 0; i < vids.length; i += 50) {
      const batch = vids.slice(i, i + 50);
      const vdata = await ytJson(`/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(batch.join(','))}&key=${encodeURIComponent(apiKey)}`);
      (vdata.items || []).forEach((vi) => {
        vmap[vi.id] = vi;
        if (vi.snippet && vi.snippet.channelId) chIds.push(vi.snippet.channelId);
      });
    }
    const chMap = await enrichChannelsViaApi(chIds, apiKey);

    const videos = rawItems.map((item) => {
      const sn = item.snippet || {};
      const vid = (item.contentDetails && item.contentDetails.videoId) || (sn.resourceId && sn.resourceId.videoId);
      if (!vid) return null;
      const title = String(sn.title || '');
      if (title === 'Private video' || title === 'Deleted video') return null;

      const vinfo = vmap[vid] || {};
      const vsn = vinfo.snippet || {};
      const vcd = vinfo.contentDetails || {};
      const vstats = vinfo.statistics || {};
      const creatorCid = String(vsn.channelId || sn.videoOwnerChannelId || '');
      const creatorTitle = String(vsn.channelTitle || sn.videoOwnerChannelTitle || '');
      const creatorInfo = chMap[creatorCid] || {};
      const addedAt = sn.publishedAt || new Date().toISOString();
      const videoPublished = vsn.publishedAt || (item.contentDetails && item.contentDetails.videoPublishedAt) || addedAt;
      const thumbs = vsn.thumbnails || sn.thumbnails || {};
      const thumb = (thumbs.maxres && thumbs.maxres.url) || (thumbs.high && thumbs.high.url) || (thumbs.medium && thumbs.medium.url) || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;

      return {
        videoId: vid,
        channelId: creatorCid,
        channelTitle: creatorTitle,
        channelAvatar: creatorInfo.avatar || '',
        channelHandle: creatorInfo.handle || '',
        title: String(vsn.title || title),
        description: String(vsn.description || sn.description || '').slice(0, 260),
        publishedAt: videoPublished,
        dateKey: extractDateKey(videoPublished),
        savedAt: addedAt,
        thumbnail: thumb,
        url: `https://www.youtube.com/watch?v=${vid}`,
        duration: formatIsoDuration(vcd.duration),
        views: Number(vstats.viewCount || 0),
        likes: Number(vstats.likeCount || 0),
        source: 'youtube_playlist',
        fromPlaylist: true,
        playlistId: pid
      };
    }).filter(Boolean);

    return {
      playlist: { playlistId: pid, title: playlistTitle || pid },
      videos
    };
  }

  async function fetchSingleVideo(rawUrl, apiKey) {
    const vid = extractVideoId(rawUrl);
    if (!vid) throw new Error('Geçerli bir YouTube video linki veya video ID gir.');
    const data = await ytJson(`/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(vid)}&key=${encodeURIComponent(apiKey)}`);
    if (!data.items || data.items.length === 0) throw new Error(`Video bulunamadı veya gizli: ${vid}`);
    const item = data.items[0];
    const sn = item.snippet || {};
    const cd = item.contentDetails || {};
    const st = item.statistics || {};
    const cid = String(sn.channelId || '');
    const chInfo = cid ? ((await enrichChannelsViaApi([cid], apiKey))[cid] || {}) : {};
    const thumbs = sn.thumbnails || {};
    const thumb = (thumbs.maxres && thumbs.maxres.url) || (thumbs.high && thumbs.high.url) || (thumbs.medium && thumbs.medium.url) || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`;
    const published = sn.publishedAt || '';
    return {
      videoId: vid,
      channelId: cid,
      channelTitle: String(sn.channelTitle || ''),
      channelAvatar: chInfo.avatar || '',
      channelHandle: chInfo.handle || '',
      title: String(sn.title || ''),
      description: String(sn.description || '').slice(0, 260),
      publishedAt: published,
      dateKey: extractDateKey(published),
      thumbnail: thumb,
      url: `https://www.youtube.com/watch?v=${vid}`,
      duration: formatIsoDuration(cd.duration),
      views: Number(st.viewCount || 0),
      likes: Number(st.likeCount || 0),
      source: 'manual_url'
    };
  }

  async function syncWatchLaterPlaylistInternal({ playlistIdOverride = null, force = false, resetDismissed = false } = {}) {
    if (wlSyncRunning) return { skipped: true, added: [] };
    if (!force && !playlistIdOverride && lastWlSyncAt && (Date.now() - lastWlSyncAt < 5000)) {
      return { skipped: true, added: [], lastSyncAt: new Date(lastWlSyncAt).toISOString() };
    }
    wlSyncRunning = true;
    try {
      const db = loadDB();
      const rawPid = playlistIdOverride ? String(playlistIdOverride).trim() : String(db.settings.watchLaterPlaylistId || '').trim();
      if (!rawPid) return { skipped: true, added: [] };
      const apiKey = requireApiKey(db);
      const pid = extractPlaylistId(rawPid);
      const fetched = await fetchPlaylistVideos(pid, apiKey);
      const remoteVideos = fetched.videos || [];
      const playlistTitle = (fetched.playlist && fetched.playlist.title) || '';

      const prevPid = db.settings.watchLaterPlaylistId || '';
      db.settings.watchLaterPlaylistId = pid;
      if (playlistTitle) db.settings.watchLaterPlaylistTitle = playlistTitle;
      if (resetDismissed || prevPid !== pid) db.dismissedWatchLaterIds = [];

      const dismissedSet = new Set(db.dismissedWatchLaterIds || []);
      const chMap = {};
      db.channels.forEach((c) => { chMap[c.channelId] = c; });
      const existingById = {};
      db.watchLater.forEach((v) => { existingById[v.videoId] = v; });

      const added = [];
      remoteVideos.forEach((v) => {
        if (!v.videoId || dismissedSet.has(v.videoId)) return;
        const ch = chMap[v.channelId];
        if (!v.channelAvatar && ch && ch.avatar) v.channelAvatar = ch.avatar;
        if (!v.channelHandle && ch && ch.handle) v.channelHandle = ch.handle;
        v.isShort = isShortVideo(v);
        v.category = classifyVideo(v, ch ? ch.category : null);

        const prev = existingById[v.videoId];
        if (prev) {
          if (v.title) prev.title = v.title;
          if (!prev.duration && v.duration) prev.duration = v.duration;
          if (v.views > (prev.views || 0)) prev.views = v.views;
          if (!prev.channelAvatar && v.channelAvatar) prev.channelAvatar = v.channelAvatar;
          if (!prev.category) prev.category = v.category;
          prev.isShort = v.isShort;
          prev.fromPlaylist = true;
          prev.playlistId = pid;
          if (v.savedAt && (!prev.savedAt || v.savedAt > prev.savedAt)) prev.savedAt = v.savedAt;
        } else {
          if (!v.savedAt) v.savedAt = new Date().toISOString();
          db.watchLater.unshift(v);
          existingById[v.videoId] = v;
          added.push(v);
        }
      });

      db.watchLater.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
      saveDB(db);
      lastWlSyncAt = Date.now();
      return {
        skipped: false,
        playlistId: pid,
        playlistTitle: db.settings.watchLaterPlaylistTitle || pid,
        totalRemote: remoteVideos.length,
        added,
        watchLaterCount: db.watchLater.length,
        lastSyncAt: new Date(lastWlSyncAt).toISOString()
      };
    } finally {
      wlSyncRunning = false;
    }
  }

  async function syncCustomListInternal(listId, { playlistUrlOverride = null, resetDismissed = false } = {}) {
    const db = loadDB();
    const target = (db.customLists || []).find((l) => l.id === listId);
    if (!target) throw new Error('Liste bulunamadı');
    const rawPid = playlistUrlOverride ? String(playlistUrlOverride).trim() : String(target.playlistId || '').trim();
    if (!rawPid) return { skipped: true, added: [], list: target };

    const apiKey = requireApiKey(db);
    const pid = extractPlaylistId(rawPid);
    const fetched = await fetchPlaylistVideos(pid, apiKey);
    const remoteVideos = fetched.videos || [];
    const playlistTitle = (fetched.playlist && fetched.playlist.title) || '';

    const prevPid = target.playlistId || '';
    target.playlistId = pid;
    if (playlistTitle) target.playlistTitle = playlistTitle;
    target.videos = Array.isArray(target.videos) ? target.videos : [];
    target.dismissedIds = Array.isArray(target.dismissedIds) ? target.dismissedIds : [];
    if (resetDismissed || prevPid !== pid) target.dismissedIds = [];

    const dismissedSet = new Set(target.dismissedIds);
    const chMap = {};
    db.channels.forEach((c) => { chMap[c.channelId] = c; });
    const existingById = {};
    target.videos.forEach((v) => { existingById[v.videoId] = v; });

    const added = [];
    remoteVideos.forEach((v) => {
      if (!v.videoId || dismissedSet.has(v.videoId)) return;
      const ch = chMap[v.channelId];
      if (!v.channelAvatar && ch && ch.avatar) v.channelAvatar = ch.avatar;
      if (!v.channelHandle && ch && ch.handle) v.channelHandle = ch.handle;
      v.isShort = isShortVideo(v);
      v.category = classifyVideo(v, ch ? ch.category : null);
      v.fromPlaylist = true;
      v.playlistId = pid;

      const prev = existingById[v.videoId];
      if (prev) {
        if (v.title) prev.title = v.title;
        if (!prev.duration && v.duration) prev.duration = v.duration;
        if (v.views > (prev.views || 0)) prev.views = v.views;
        if (!prev.channelAvatar && v.channelAvatar) prev.channelAvatar = v.channelAvatar;
        prev.isShort = v.isShort;
        prev.fromPlaylist = true;
        prev.playlistId = pid;
        if (v.savedAt && (!prev.savedAt || v.savedAt > prev.savedAt)) prev.savedAt = v.savedAt;
      } else {
        if (!v.savedAt) v.savedAt = new Date().toISOString();
        target.videos.unshift(v);
        existingById[v.videoId] = v;
        added.push(v);
      }
    });

    target.videos.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
    target.lastSyncedAt = new Date().toISOString();
    saveDB(db);
    return {
      skipped: false,
      list: target,
      playlistId: pid,
      playlistTitle: target.playlistTitle || pid,
      totalRemote: remoteVideos.length,
      added
    };
  }

  function parseCsvRows(text) {
    return String(text || '')
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const cols = [];
        let cur = '';
        let inQuotes = false;
        for (let i = 0; i < line.length; i++) {
          const ch = line[i];
          if (ch === '"') inQuotes = !inQuotes;
          else if (ch === ',' && !inQuotes) { cols.push(cur.trim()); cur = ''; }
          else cur += ch;
        }
        cols.push(cur.trim());
        return cols;
      });
  }

  async function request(rawUrl, options = {}) {
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? (typeof options.body === 'string' ? JSON.parse(options.body) : options.body) : {};
    const parsedUrl = new URL(rawUrl, 'http://local.app');
    const path = parsedUrl.pathname.replace(/^\/api/, '');
    const query = parsedUrl.searchParams;

    // GET /api/state
    if (method === 'GET' && path === '/state') {
      const db = loadDB();
      const apiKey = (db.settings.apiKey || '').trim();
      const tKey = todayKey();
      const watchedSet = new Set(db.watchedIds || []);

      const channels = db.channels.map((ch) => {
        const vids = db.videos[ch.channelId] || [];
        const todayAll = vids.filter((v) => v.dateKey === tKey);
        const todayUnwatched = todayAll.filter((v) => !watchedSet.has(v.videoId)).length;
        const latest = vids[0];
        return {
          ...ch,
          favorite: !!ch.favorite,
          category: ch.category || 'Genel',
          videoCount: vids.length,
          todayTotalCount: todayAll.length,
          todayCount: todayUnwatched,
          latestVideoDate: latest ? latest.dateKey : null,
          latestVideoTitle: latest ? latest.title : null
        };
      });

      const customLists = (db.customLists || []).map((l) => ({
        id: l.id,
        name: l.name,
        color: l.color || '#10b981',
        playlistId: l.playlistId || '',
        playlistTitle: l.playlistTitle || '',
        count: (l.videos || []).length,
        lastSyncedAt: l.lastSyncedAt || null
      }));

      const videoListMap = {};
      (db.customLists || []).forEach((l) => {
        (l.videos || []).forEach((v) => {
          if (!v.videoId) return;
          if (!videoListMap[v.videoId]) videoListMap[v.videoId] = [];
          videoListMap[v.videoId].push(l.id);
        });
      });

      return {
        today: tKey,
        settings: {
          hasApiKey: !!apiKey,
          apiKeyMasked: apiKey ? `${apiKey.slice(0, 6)}••••${apiKey.slice(-4)}` : '',
          hasOAuthToken: false,
          myChannelId: db.settings.myChannelId || '',
          watchLaterPlaylistId: db.settings.watchLaterPlaylistId || '',
          watchLaterPlaylistTitle: db.settings.watchLaterPlaylistTitle || '',
          watchLaterLastSyncAt: lastWlSyncAt ? new Date(lastWlSyncAt).toISOString() : null,
          lastAutoSyncAt: lastAutoSyncAt ? new Date(lastAutoSyncAt).toISOString() : null
        },
        categories: CHANNEL_CATEGORIES,
        channels,
        customLists,
        videoListMap,
        watchLaterIds: db.watchLater.map((v) => v.videoId),
        watchLaterCount: db.watchLater.length,
        watchedIds: db.watchedIds
      };
    }

    // POST /api/settings
    if (method === 'POST' && path === '/settings') {
      const db = loadDB();
      if ('apiKey' in body) db.settings.apiKey = String(body.apiKey || '').trim();
      if ('myChannelId' in body) db.settings.myChannelId = String(body.myChannelId || '').trim();
      if ('watchLaterPlaylistId' in body) {
        const rawWl = String(body.watchLaterPlaylistId || '').trim();
        db.settings.watchLaterPlaylistId = rawWl ? extractPlaylistId(rawWl) : '';
        if (!rawWl) db.settings.watchLaterPlaylistTitle = '';
      }
      saveDB(db);
      return { ok: true };
    }

    // POST /api/watched/toggle
    if (method === 'POST' && path === '/watched/toggle') {
      const vid = String(body.videoId || '').trim();
      if (!vid) throw new Error('Geçersiz video ID');
      const db = loadDB();
      const idx = db.watchedIds.indexOf(vid);
      const target = 'watched' in body ? !!body.watched : idx === -1;
      if (target && idx === -1) db.watchedIds.push(vid);
      else if (!target && idx !== -1) db.watchedIds.splice(idx, 1);
      if (db.watchedIds.length > 5000) db.watchedIds = db.watchedIds.slice(-5000);
      saveDB(db);
      return { ok: true, videoId: vid, watched: target, watchedIds: db.watchedIds };
    }

    // POST /api/watched/mark-many
    if (method === 'POST' && path === '/watched/mark-many') {
      const vids = Array.isArray(body.videoIds) ? body.videoIds.map(String).filter(Boolean) : [];
      const db = loadDB();
      const set = new Set(db.watchedIds);
      vids.forEach((v) => { if (!set.has(v)) { db.watchedIds.push(v); set.add(v); } });
      if (db.watchedIds.length > 5000) db.watchedIds = db.watchedIds.slice(-5000);
      saveDB(db);
      return { ok: true, marked: vids.length, watchedIds: db.watchedIds };
    }

    // POST /api/recategorize
    if (method === 'POST' && path === '/recategorize') {
      const db = loadDB();
      const overwrite = !!body.overwriteManual;
      let chUpdated = 0;
      let vUpdated = 0;
      db.channels.forEach((ch) => {
        const vids = db.videos[ch.channelId] || [];
        if (overwrite || !ch.category || !ch.categoryManual) {
          ch.category = classifyChannel(ch, vids);
          chUpdated++;
        }
        vids.forEach((v) => {
          if (v.publishedAt) v.dateKey = extractDateKey(v.publishedAt);
          v.isShort = isShortVideo(v);
          if (overwrite || !v.category || !v.categoryManual) {
            v.category = classifyVideo(v, ch.category);
            vUpdated++;
          }
        });
      });
      db.watchLater.forEach((v) => {
        if (v.publishedAt) v.dateKey = extractDateKey(v.publishedAt);
        v.isShort = isShortVideo(v);
        if (overwrite || !v.category) v.category = classifyVideo(v);
      });
      (db.customLists || []).forEach((cl) => {
        (cl.videos || []).forEach((v) => {
          if (v.publishedAt) v.dateKey = extractDateKey(v.publishedAt);
          v.isShort = isShortVideo(v);
          if (overwrite || !v.category) v.category = classifyVideo(v);
        });
      });
      saveDB(db);
      return { ok: true, updatedChannels: chUpdated, updatedVideos: vUpdated };
    }

    // GET /api/youtube/search-channels
    if (method === 'GET' && path === '/youtube/search-channels') {
      const db = loadDB();
      const apiKey = requireApiKey(db);
      const results = await searchChannels(query.get('q') || '', apiKey);
      return { results };
    }

    // POST /api/channels
    if (method === 'POST' && path === '/channels') {
      const db = loadDB();
      const apiKey = requireApiKey(db);
      let meta;
      if (body.channelId && body.title) {
        meta = {
          channelId: String(body.channelId).trim(),
          title: String(body.title).trim(),
          handle: String(body.handle || '').trim(),
          avatar: String(body.avatar || '').trim(),
          subscribers: String(body.subscribers || '').trim(),
          uploadsPlaylistId: String(body.channelId).startsWith('UC') ? `UU${String(body.channelId).slice(2)}` : '',
          url: `https://www.youtube.com/channel/${String(body.channelId).trim()}`,
          source: body.source || 'youtube_api'
        };
      } else {
        meta = await resolveChannel(body.channelId || body.query || '', apiKey);
      }

      db.dismissedChannels = (db.dismissedChannels || []).filter((id) => id !== meta.channelId);
      const existing = db.channels.find((c) => c.channelId === meta.channelId);
      if (existing) {
        Object.keys(meta).forEach((k) => { if (meta[k]) existing[k] = meta[k]; });
      } else {
        meta.addedAt = new Date().toISOString();
        meta.favorite = false;
        meta.category = classifyChannel(meta, []);
        db.channels.unshift(meta);
      }
      saveDB(db);

      const fetched = await fetchChannelVideos(meta.channelId, apiKey, 1);
      const videos = mergeChannelVideos(db, meta.channelId, fetched);
      saveDB(db);
      return { ok: true, channel: meta, videos, engine: 'youtube_api' };
    }

    // POST /api/channels/:id/favorite
    const favMatch = path.match(/^\/channels\/([^/]+)\/favorite$/);
    if (method === 'POST' && favMatch) {
      const cid = decodeURIComponent(favMatch[1]);
      const db = loadDB();
      const ch = db.channels.find((c) => c.channelId === cid);
      if (!ch) throw new Error('Kanal bulunamadı');
      ch.favorite = 'favorite' in body ? !!body.favorite : !ch.favorite;
      saveDB(db);
      return { ok: true, channelId: cid, favorite: ch.favorite };
    }

    // POST /api/channels/:id/category
    const catMatch = path.match(/^\/channels\/([^/]+)\/category$/);
    if (method === 'POST' && catMatch) {
      const cid = decodeURIComponent(catMatch[1]);
      const cat = String(body.category || '').trim();
      if (!cat) throw new Error('Kategori boş olamaz');
      const db = loadDB();
      const ch = db.channels.find((c) => c.channelId === cid);
      if (!ch) throw new Error('Kanal bulunamadı');
      ch.category = cat;
      ch.categoryManual = true;
      saveDB(db);
      return { ok: true, channelId: cid, category: cat };
    }

    // DELETE /api/channels/:id
    const delMatch = path.match(/^\/channels\/([^/]+)$/);
    if (method === 'DELETE' && delMatch) {
      const cid = decodeURIComponent(delMatch[1]);
      const db = loadDB();
      db.channels = db.channels.filter((c) => c.channelId !== cid);
      delete db.videos[cid];
      if (!db.dismissedChannels.includes(cid)) db.dismissedChannels.push(cid);
      saveDB(db);
      return { ok: true, deleted: cid };
    }

    // GET /api/channels/:id/videos
    const vidMatch = path.match(/^\/channels\/([^/]+)\/videos$/);
    if (method === 'GET' && vidMatch) {
      const cid = decodeURIComponent(vidMatch[1]);
      const forceRefresh = query.get('refresh') === '1';
      const db = loadDB();
      const apiKey = (db.settings.apiKey || '').trim();

      if (cid === 'all' || cid === 'favorites') {
        const channels = cid === 'favorites' ? db.channels.filter((c) => c.favorite) : db.channels;
        if (forceRefresh && channels.length > 0 && apiKey) {
          await Promise.all(channels.map(async (ch) => {
            try {
              const fetched = await fetchChannelVideos(ch.channelId, apiKey, 1);
              mergeChannelVideos(db, ch.channelId, fetched);
            } catch (_) { /* ignore */ }
          }));
          saveDB(db);
        }
        const allVideos = [];
        channels.forEach((ch) => {
          (db.videos[ch.channelId] || []).forEach((v) => {
            allVideos.push({
              ...v,
              channelTitle: ch.title,
              channelAvatar: ch.avatar,
              channelHandle: ch.handle
            });
          });
        });
        allVideos.sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
        return { channelId: cid, videos: allVideos, engine: 'youtube_api' };
      }

      const ch = db.channels.find((c) => c.channelId === cid);
      if (!ch) throw new Error('Kanal bulunamadı');
      let cached = db.videos[cid] || [];
      const stale = !ch.lastSyncedAt || (Date.now() - new Date(ch.lastSyncedAt).getTime() > 900_000);
      if ((forceRefresh || cached.length === 0 || stale) && apiKey) {
        const fetched = await fetchChannelVideos(cid, apiKey, 1);
        cached = mergeChannelVideos(db, cid, fetched);
        saveDB(db);
      }
      const enriched = cached.map((v) => ({
        ...v,
        channelTitle: ch.title,
        channelAvatar: ch.avatar,
        channelHandle: ch.handle
      }));
      return { channelId: cid, channel: ch, videos: enriched, engine: 'youtube_api' };
    }

    // POST /api/youtube/sync-subscriptions
    if (method === 'POST' && path === '/youtube/sync-subscriptions') {
      const db = loadDB();
      const apiKey = requireApiKey(db);
      const username = String(body.username || db.settings.myChannelId || '').trim();
      if (!username) throw new Error('Lütfen YouTube kullanıcı adını (@kullaniciadi) gir.');
      const res = await fetchSubscriptions(username, apiKey);
      const subs = res.subscriptions || [];
      const enriched = await enrichChannelsViaApi(subs.map((s) => s.channelId), apiKey);

      db.settings.myChannelId = username;
      db.dismissedChannels = [];
      let added = 0;
      subs.forEach((sub) => {
        const info = enriched[sub.channelId];
        if (info) {
          if (info.title) sub.title = info.title;
          if (info.handle) sub.handle = info.handle;
          if (info.avatar) sub.avatar = info.avatar;
          if (info.subscribers) sub.subscribers = info.subscribers;
        }
        const existing = db.channels.find((c) => c.channelId === sub.channelId);
        if (existing) {
          if (sub.title) existing.title = sub.title;
          if (sub.avatar) existing.avatar = sub.avatar;
          if (sub.handle) existing.handle = sub.handle;
          if (sub.subscribers) existing.subscribers = sub.subscribers;
        } else {
          sub.addedAt = new Date().toISOString();
          sub.favorite = false;
          sub.category = classifyChannel(sub, []);
          db.channels.push(sub);
          added++;
        }
      });
      saveDB(db);

      if (body.fetchVideos) {
        const chunks = [];
        for (let i = 0; i < db.channels.length; i += 6) {
          chunks.push(db.channels.slice(i, i + 6));
        }
        for (const chunk of chunks) {
          await Promise.all(chunk.map(async (ch) => {
            try {
              const vids = await fetchChannelVideos(ch.channelId, apiKey, 1);
              mergeChannelVideos(db, ch.channelId, vids);
            } catch (_) { /* ignore */ }
          }));
          saveDB(db);
        }
      }
      if (db.settings.watchLaterPlaylistId) {
        try { await syncWatchLaterPlaylistInternal({ force: true }); } catch (_) { /* ignore */ }
      }
      return { ok: true, owner: res.owner, totalFound: subs.length, added };
    }

    // POST /api/youtube/auto-sync
    if (method === 'POST' && path === '/youtube/auto-sync') {
      const force = !!body.force;
      if (autoSyncRunning) return { ok: true, skipped: true, addedCount: 0, added: [], removedCount: 0, removed: [], watchLaterAddedCount: 0, watchLaterAdded: [], listsAddedCount: 0, listsAdded: [] };
      if (!force && lastAutoSyncAt && (Date.now() - lastAutoSyncAt < 20_000)) {
        return { ok: true, skipped: true, addedCount: 0, added: [], removedCount: 0, removed: [], watchLaterAddedCount: 0, watchLaterAdded: [], listsAddedCount: 0, listsAdded: [] };
      }
      autoSyncRunning = true;
      try {
        const db = loadDB();
        const apiKey = (db.settings.apiKey || '').trim();
        const username = (db.settings.myChannelId || '').trim();
        const wlPid = (db.settings.watchLaterPlaylistId || '').trim();
        const linkedLists = (db.customLists || []).filter((l) => (l.playlistId || '').trim());
        if (!apiKey || (!username && !wlPid && linkedLists.length === 0)) {
          return { ok: true, skipped: true, addedCount: 0, added: [], removedCount: 0, removed: [], watchLaterAddedCount: 0, watchLaterAdded: [], listsAddedCount: 0, listsAdded: [] };
        }

        const addedChannels = [];
        const removedChannels = [];
        if (username) {
          try {
            const res = await fetchSubscriptions(username, apiKey);
            const remoteSubs = res.subscriptions || [];
            if (remoteSubs.length > 0) {
              const remoteIds = new Set(remoteSubs.map((s) => s.channelId));
              const kept = [];
              db.channels.forEach((c) => {
                if (!remoteIds.has(c.channelId) && !c.keepManual) {
                  removedChannels.push(c);
                  delete db.videos[c.channelId];
                } else {
                  kept.push(c);
                }
              });
              if (removedChannels.length > 0) {
                db.channels = kept;
                saveDB(db);
              }

              const existingIds = new Set(db.channels.map((c) => c.channelId));
              const dismissedIds = new Set(db.dismissedChannels || []);
              const newSubs = remoteSubs.filter((s) => !existingIds.has(s.channelId) && !dismissedIds.has(s.channelId));
              if (newSubs.length > 0) {
                const enriched = await enrichChannelsViaApi(newSubs.map((s) => s.channelId), apiKey);
                newSubs.forEach((sub) => {
                  const info = enriched[sub.channelId];
                  if (info) Object.assign(sub, info);
                  sub.addedAt = new Date().toISOString();
                  sub.favorite = false;
                  sub.category = classifyChannel(sub, []);
                  db.channels.unshift(sub);
                  addedChannels.push(sub);
                });
                saveDB(db);
                for (const ch of addedChannels) {
                  try {
                    const vids = await fetchChannelVideos(ch.channelId, apiKey, 1);
                    mergeChannelVideos(db, ch.channelId, vids);
                  } catch (_) { /* ignore */ }
                }
                saveDB(db);
              }
            }
          } catch (_) { /* ignore */ }
        }

        let wlAdded = [];
        if (wlPid) {
          try {
            const wlRes = await syncWatchLaterPlaylistInternal({ force });
            wlAdded = wlRes.added || [];
          } catch (_) { /* ignore */ }
        }

        const listsAdded = [];
        for (const cl of linkedLists) {
          try {
            const lres = await syncCustomListInternal(cl.id);
            (lres.added || []).forEach((v) => {
              listsAdded.push({ listId: cl.id, listName: cl.name, videoId: v.videoId, title: v.title });
            });
          } catch (_) { /* ignore */ }
        }

        lastAutoSyncAt = Date.now();
        return {
          ok: true,
          skipped: false,
          addedCount: addedChannels.length,
          added: addedChannels.map((c) => ({ channelId: c.channelId, title: c.title, category: c.category })),
          removedCount: removedChannels.length,
          removed: removedChannels.map((c) => ({ channelId: c.channelId, title: c.title })),
          watchLaterAddedCount: wlAdded.length,
          watchLaterAdded: wlAdded.map((v) => ({ videoId: v.videoId, title: v.title })),
          listsAddedCount: listsAdded.length,
          listsAdded,
          lastSyncAt: new Date(lastAutoSyncAt).toISOString()
        };
      } finally {
        autoSyncRunning = false;
      }
    }

    // POST /api/lists
    if (method === 'POST' && path === '/lists') {
      const name = String(body.name || '').trim();
      if (!name) throw new Error('Liste adı boş olamaz.');
      const color = String(body.color || '#10b981').trim() || '#10b981';
      const playlistUrl = String(body.playlistUrl || '').trim();
      const pid = playlistUrl ? extractPlaylistId(playlistUrl) : '';
      const listId = `list_${Date.now()}_${Math.floor(Math.random() * 9000 + 1000)}`;
      const newList = {
        id: listId,
        name,
        color,
        playlistId: pid,
        playlistTitle: '',
        videos: [],
        dismissedIds: [],
        createdAt: new Date().toISOString(),
        lastSyncedAt: null
      };
      const db = loadDB();
      db.customLists.push(newList);
      saveDB(db);

      let addedCount = 0;
      let finalList = newList;
      if (pid) {
        try {
          const sres = await syncCustomListInternal(listId, { playlistUrlOverride: pid, resetDismissed: true });
          addedCount = (sres.added || []).length;
          finalList = sres.list || newList;
        } catch (err) {
          const rollback = loadDB();
          rollback.customLists = rollback.customLists.filter((l) => l.id !== listId);
          saveDB(rollback);
          throw err;
        }
      }
      return { ok: true, list: finalList, addedCount };
    }

    // DELETE /api/lists/:id
    const listDelMatch = path.match(/^\/lists\/([^/]+)$/);
    if (method === 'DELETE' && listDelMatch) {
      const lid = decodeURIComponent(listDelMatch[1]);
      const db = loadDB();
      db.customLists = (db.customLists || []).filter((l) => l.id !== lid);
      saveDB(db);
      return { ok: true, deleted: lid };
    }

    // GET /api/lists/:id/videos
    const listVidMatch = path.match(/^\/lists\/([^/]+)\/videos$/);
    if (method === 'GET' && listVidMatch) {
      const lid = decodeURIComponent(listVidMatch[1]);
      if (query.get('refresh') === '1') {
        try { await syncCustomListInternal(lid); } catch (_) { /* ignore */ }
      }
      const db = loadDB();
      const list = (db.customLists || []).find((l) => l.id === lid);
      if (!list) throw new Error('Liste bulunamadı');
      const chMap = {};
      db.channels.forEach((c) => { chMap[c.channelId] = c; });
      const videos = (list.videos || [])
        .slice()
        .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')))
        .map((v) => {
          const ch = chMap[v.channelId];
          if (!ch) return v;
          return {
            ...v,
            channelAvatar: v.channelAvatar || ch.avatar,
            channelHandle: v.channelHandle || ch.handle,
            channelTitle: v.channelTitle || ch.title
          };
        });
      return {
        list: {
          id: list.id,
          name: list.name,
          color: list.color || '#10b981',
          playlistId: list.playlistId || '',
          playlistTitle: list.playlistTitle || '',
          count: videos.length
        },
        videos
      };
    }

    // POST /api/lists/:id/sync
    const listSyncMatch = path.match(/^\/lists\/([^/]+)\/sync$/);
    if (method === 'POST' && listSyncMatch) {
      const lid = decodeURIComponent(listSyncMatch[1]);
      if (body.disconnect) {
        const db = loadDB();
        const target = (db.customLists || []).find((l) => l.id === lid);
        if (!target) throw new Error('Liste bulunamadı');
        target.playlistId = '';
        target.playlistTitle = '';
        saveDB(db);
        return { ok: true, disconnected: true };
      }
      const rawUrl = String(body.playlistUrl || body.playlistId || '').trim();
      const sres = await syncCustomListInternal(lid, {
        playlistUrlOverride: rawUrl || null,
        resetDismissed: !!rawUrl || !!body.resetDismissed
      });
      if (sres.skipped && !rawUrl) throw new Error('Bu listeye bağlı bir YouTube oynatma listesi yok.');
      return {
        ok: true,
        playlistId: sres.playlistId,
        playlistTitle: sres.playlistTitle,
        totalRemote: sres.totalRemote || 0,
        addedCount: (sres.added || []).length,
        added: (sres.added || []).map((v) => ({ videoId: v.videoId, title: v.title }))
      };
    }

    // POST /api/lists/:id/toggle-video
    const listToggleMatch = path.match(/^\/lists\/([^/]+)\/toggle-video$/);
    if (method === 'POST' && listToggleMatch) {
      const lid = decodeURIComponent(listToggleMatch[1]);
      const vid = String(body.videoId || (body.video && body.video.videoId) || '').trim();
      if (!vid) throw new Error('Geçersiz video ID');
      const db = loadDB();
      const target = (db.customLists || []).find((l) => l.id === lid);
      if (!target) throw new Error('Liste bulunamadı');
      target.videos = Array.isArray(target.videos) ? target.videos : [];
      target.dismissedIds = Array.isArray(target.dismissedIds) ? target.dismissedIds : [];
      const idx = target.videos.findIndex((v) => v.videoId === vid);
      let saved = false;
      if (idx !== -1) {
        const [removed] = target.videos.splice(idx, 1);
        if (removed && removed.fromPlaylist && !target.dismissedIds.includes(vid)) {
          target.dismissedIds.push(vid);
        }
        saved = false;
      } else {
        const vobj = body.video && typeof body.video === 'object' ? { ...body.video } : {};
        vobj.videoId = vid;
        vobj.savedAt = new Date().toISOString();
        target.videos.unshift(vobj);
        target.dismissedIds = target.dismissedIds.filter((id) => id !== vid);
        saved = true;
      }
      saveDB(db);
      return { ok: true, listId: lid, videoId: vid, saved, count: target.videos.length };
    }

    // POST /api/lists/:id/add-url
    const listUrlMatch = path.match(/^\/lists\/([^/]+)\/add-url$/);
    if (method === 'POST' && listUrlMatch) {
      const lid = decodeURIComponent(listUrlMatch[1]);
      const rawUrl = String(body.url || '').trim();
      if (!rawUrl) throw new Error('Lütfen bir YouTube video linki yapıştır.');
      const vid = extractVideoId(rawUrl);
      if (!vid && /[?&]list=/i.test(rawUrl)) {
        const sres = await syncCustomListInternal(lid, { playlistUrlOverride: rawUrl, resetDismissed: true });
        return { ok: true, isPlaylist: true, playlistTitle: sres.playlistTitle, addedCount: (sres.added || []).length };
      }
      const db = loadDB();
      const apiKey = requireApiKey(db);
      const video = await fetchSingleVideo(rawUrl, apiKey);
      const target = (db.customLists || []).find((l) => l.id === lid);
      if (!target) throw new Error('Liste bulunamadı');
      target.videos = Array.isArray(target.videos) ? target.videos : [];
      target.dismissedIds = (target.dismissedIds || []).filter((id) => id !== video.videoId);
      const ch = db.channels.find((c) => c.channelId === video.channelId);
      if (!video.channelAvatar && ch && ch.avatar) video.channelAvatar = ch.avatar;
      video.isShort = isShortVideo(video);
      video.category = classifyVideo(video, ch ? ch.category : null);
      video.savedAt = new Date().toISOString();
      target.videos = target.videos.filter((v) => v.videoId !== video.videoId);
      target.videos.unshift(video);
      saveDB(db);
      return { ok: true, video };
    }

    // GET /api/youtube/my-playlists
    if (method === 'GET' && path === '/youtube/my-playlists') {
      const db = loadDB();
      const apiKey = requireApiKey(db);
      const username = String(query.get('username') || db.settings.myChannelId || '').trim();
      if (!username) throw new Error('Önce Ayarlar → Kullanıcı Adı kısmından YouTube kullanıcı adını (@handle) gir.');
      const owner = await resolveChannel(username, apiKey);
      const data = await ytJson(`/playlists?part=snippet,contentDetails&channelId=${encodeURIComponent(owner.channelId)}&maxResults=25&key=${encodeURIComponent(apiKey)}`);
      const playlists = (data.items || []).map((item) => {
        const sn = item.snippet || {};
        const cd = item.contentDetails || {};
        const thumbs = sn.thumbnails || {};
        return {
          playlistId: String(item.id || ''),
          title: String(sn.title || ''),
          itemCount: Number(cd.itemCount || 0),
          thumbnail: (thumbs.medium && thumbs.medium.url) || (thumbs.default && thumbs.default.url) || '',
          url: `https://www.youtube.com/playlist?list=${item.id}`
        };
      });
      return { ok: true, owner, playlists, engine: 'youtube_api' };
    }

    // GET /api/watch-later
    if (method === 'GET' && path === '/watch-later') {
      if (query.get('refresh') === '1') {
        try { await syncWatchLaterPlaylistInternal({ force: true }); } catch (_) { /* ignore */ }
      }
      const db = loadDB();
      const chMap = {};
      db.channels.forEach((c) => { chMap[c.channelId] = c; });
      const list = (db.watchLater || [])
        .slice()
        .sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')))
        .map((v) => {
          const ch = chMap[v.channelId];
          if (!ch) return v;
          return {
            ...v,
            channelAvatar: v.channelAvatar || ch.avatar,
            channelHandle: v.channelHandle || ch.handle,
            channelTitle: v.channelTitle || ch.title
          };
        });
      return {
        videos: list,
        count: list.length,
        playlistId: db.settings.watchLaterPlaylistId || '',
        playlistTitle: db.settings.watchLaterPlaylistTitle || ''
      };
    }

    // POST /api/watch-later/sync
    if (method === 'POST' && path === '/watch-later/sync') {
      if (body.disconnect) {
        const db = loadDB();
        db.settings.watchLaterPlaylistId = '';
        db.settings.watchLaterPlaylistTitle = '';
        saveDB(db);
        return { ok: true, disconnected: true };
      }
      const rawInput = String(body.playlistUrl || body.playlistId || '').trim();
      const pidOverride = rawInput ? extractPlaylistId(rawInput) : null;
      const res = await syncWatchLaterPlaylistInternal({
        playlistIdOverride: pidOverride,
        force: true,
        resetDismissed: !!pidOverride || !!body.resetDismissed
      });
      if (res.skipped && !pidOverride) throw new Error('Henüz bağlı bir YouTube oynatma listesi yok.');
      return {
        ok: true,
        playlistId: res.playlistId,
        playlistTitle: res.playlistTitle,
        totalRemote: res.totalRemote || 0,
        addedCount: (res.added || []).length,
        added: (res.added || []).map((v) => ({ videoId: v.videoId, title: v.title })),
        watchLaterCount: res.watchLaterCount || 0,
        lastSyncAt: res.lastSyncAt
      };
    }

    // POST /api/watch-later/add-url
    if (method === 'POST' && path === '/watch-later/add-url') {
      const rawUrl = String(body.url || body.videoUrl || '').trim();
      if (!rawUrl) throw new Error('Lütfen bir YouTube video linki yapıştır.');
      const vid = extractVideoId(rawUrl);
      if (!vid && /[?&]list=/i.test(rawUrl)) {
        const pid = extractPlaylistId(rawUrl);
        const res = await syncWatchLaterPlaylistInternal({ playlistIdOverride: pid, force: true, resetDismissed: true });
        return {
          ok: true,
          isPlaylist: true,
          playlistId: res.playlistId,
          playlistTitle: res.playlistTitle,
          totalRemote: res.totalRemote || 0,
          addedCount: (res.added || []).length,
          watchLaterCount: res.watchLaterCount || 0
        };
      }
      const db = loadDB();
      const apiKey = requireApiKey(db);
      const video = await fetchSingleVideo(rawUrl, apiKey);
      const ch = db.channels.find((c) => c.channelId === video.channelId);
      if (!video.channelAvatar && ch && ch.avatar) video.channelAvatar = ch.avatar;
      video.isShort = isShortVideo(video);
      video.category = classifyVideo(video, ch ? ch.category : null);
      video.savedAt = new Date().toISOString();

      db.dismissedWatchLaterIds = (db.dismissedWatchLaterIds || []).filter((id) => id !== video.videoId);
      const existingIdx = db.watchLater.findIndex((v) => v.videoId === video.videoId);
      let alreadyExists = false;
      if (existingIdx !== -1) {
        alreadyExists = true;
        db.watchLater[existingIdx].savedAt = video.savedAt;
      } else {
        db.watchLater.unshift(video);
      }
      db.watchLater.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
      saveDB(db);
      return {
        ok: true,
        video,
        alreadyExists,
        watchLaterIds: db.watchLater.map((v) => v.videoId),
        watchLaterCount: db.watchLater.length
      };
    }

    // POST /api/watch-later/toggle
    if (method === 'POST' && path === '/watch-later/toggle') {
      const vid = String(body.videoId || (body.video && body.video.videoId) || '').trim();
      if (!vid) throw new Error('Geçersiz video ID');
      const db = loadDB();
      const idx = db.watchLater.findIndex((v) => v.videoId === vid);
      let saved = false;
      if (idx !== -1) {
        const [removed] = db.watchLater.splice(idx, 1);
        if (removed && removed.fromPlaylist && !db.dismissedWatchLaterIds.includes(vid)) {
          db.dismissedWatchLaterIds.push(vid);
        }
        saved = false;
      } else {
        const vobj = body.video && typeof body.video === 'object' ? { ...body.video } : {};
        vobj.videoId = vid;
        vobj.savedAt = new Date().toISOString();
        db.watchLater.unshift(vobj);
        db.dismissedWatchLaterIds = (db.dismissedWatchLaterIds || []).filter((id) => id !== vid);
        saved = true;
      }
      saveDB(db);
      return {
        ok: true,
        saved,
        videoId: vid,
        watchLaterIds: db.watchLater.map((v) => v.videoId),
        watchLaterCount: db.watchLater.length
      };
    }

    // POST /api/youtube/import-csv
    if (method === 'POST' && path === '/youtube/import-csv') {
      const rows = parseCsvRows(body.csv || '');
      if (rows.length === 0) throw new Error('CSV içeriği boş.');
      const db = loadDB();
      let total = 0;
      let added = 0;
      rows.forEach((row) => {
        const cid = (row[0] || '').trim();
        if (!cid.startsWith('UC') || cid.length < 20) return;
        total++;
        const url = (row[1] || '').trim();
        const title = (row[2] || '').trim() || cid;
        if (!db.channels.some((c) => c.channelId === cid)) {
          db.channels.push({
            channelId: cid,
            title,
            handle: '',
            avatar: '',
            subscribers: '',
            uploadsPlaylistId: `UU${cid.slice(2)}`,
            url: url || `https://www.youtube.com/channel/${cid}`,
            source: 'takeout_csv',
            favorite: false,
            category: classifyChannel({ title }, []),
            addedAt: new Date().toISOString()
          });
          added++;
        }
      });
      saveDB(db);
      return { ok: true, totalFound: total, added };
    }

    // POST /api/watch-later/import-csv
    if (method === 'POST' && path === '/watch-later/import-csv') {
      const rows = parseCsvRows(body.csv || '');
      const entries = [];
      rows.forEach((row) => {
        const vid = (row[0] || '').trim();
        if (/^[\w-]{11}$/.test(vid)) entries.push([vid, (row[1] || '').trim()]);
      });
      if (entries.length === 0) throw new Error('CSV içinde geçerli YouTube video ID bulunamadı.');

      const db = loadDB();
      const apiKey = (db.settings.apiKey || '').trim();
      const vmap = {};
      if (apiKey) {
        const ids = Array.from(new Set(entries.map((e) => e[0])));
        for (let i = 0; i < ids.length; i += 50) {
          const batch = ids.slice(i, i + 50);
          try {
            const vdata = await ytJson(`/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(batch.join(','))}&key=${encodeURIComponent(apiKey)}`);
            (vdata.items || []).forEach((vi) => { vmap[vi.id] = vi; });
          } catch (_) { /* ignore */ }
        }
      }

      let added = 0;
      entries.forEach(([vid, ts]) => {
        if (db.watchLater.some((v) => v.videoId === vid)) return;
        const vi = vmap[vid];
        const sn = (vi && vi.snippet) || {};
        const cd = (vi && vi.contentDetails) || {};
        const st = (vi && vi.statistics) || {};
        const thumbs = sn.thumbnails || {};
        const v = {
          videoId: vid,
          channelId: sn.channelId || '',
          channelTitle: sn.channelTitle || 'YouTube',
          title: sn.title || `YouTube Video (${vid})`,
          description: String(sn.description || '').slice(0, 260),
          publishedAt: sn.publishedAt || ts || '',
          dateKey: extractDateKey(sn.publishedAt || ts || ''),
          savedAt: ts || new Date().toISOString(),
          thumbnail: (thumbs.high && thumbs.high.url) || (thumbs.medium && thumbs.medium.url) || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
          url: `https://www.youtube.com/watch?v=${vid}`,
          duration: formatIsoDuration(cd.duration),
          views: Number(st.viewCount || 0),
          likes: Number(st.likeCount || 0),
          source: 'takeout_wl_csv'
        };
        v.isShort = isShortVideo(v);
        v.category = classifyVideo(v);
        db.watchLater.push(v);
        added++;
      });
      db.watchLater.sort((a, b) => String(b.savedAt || '').localeCompare(String(a.savedAt || '')));
      saveDB(db);
      return { ok: true, totalFound: entries.length, added };
    }

    // Export / Import full backup JSON
    if (method === 'GET' && path === '/backup/export') {
      return loadDB();
    }
    if (method === 'POST' && path === '/backup/import') {
      if (!body || typeof body !== 'object') throw new Error('Geçersiz yedek dosyası');
      const def = defaultData();
      const merged = {
        ...def,
        ...body,
        settings: { ...def.settings, ...(body.settings || {}) }
      };
      saveDB(merged);
      return { ok: true, channels: (merged.channels || []).length, watchLater: (merged.watchLater || []).length };
    }

    throw new Error(`Endpoint bulunamadı: ${method} ${path}`);
  }

  window.LocalBackend = { request };
})();
