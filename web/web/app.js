(() => {
  'use strict';

  const ISTANBUL_TZ = 'Europe/Istanbul';
  const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const MONTHS_SHORT_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

  const THEMES = [
    { id: 'ocean', icon: '🌊', label: 'Okyanus' },
    { id: 'forest', icon: '🌿', label: 'Zümrüt' },
    { id: 'paper', icon: '☀️', label: 'Açık Kağıt' },
    { id: 'espresso', icon: '☕', label: 'Gece Kahve' }
  ];

  const istDateFmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISTANBUL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  const istPartsFmt = new Intl.DateTimeFormat('en-GB', {
    timeZone: ISTANBUL_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });

  const $ = (id) => document.getElementById(id);

  function getIstanbulDateKey(dt = new Date()) {
    return istDateFmt.format(dt);
  }

  function getIstanbulParts(dt) {
    const map = {};
    istPartsFmt.formatToParts(dt).forEach((p) => { map[p.type] = p.value; });
    return {
      year: Number(map.year),
      month: Number(map.month),
      day: Number(map.day),
      hour: map.hour === '24' ? '00' : map.hour,
      minute: map.minute
    };
  }

  function shiftDateKey(baseKey, delta) {
    const [y, m, d] = baseKey.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    dt.setUTCDate(dt.getUTCDate() + delta);
    return istDateFmt.format(dt);
  }

  function formatDateTR(dateKey, short = false) {
    if (!dateKey || dateKey.length < 10) return '';
    const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
    if (!y || !m || !d) return dateKey;
    return `${d} ${(short ? MONTHS_SHORT_TR : MONTHS_TR)[m - 1]} ${y}`;
  }

  function formatShortDayMonth(dateKey) {
    if (!dateKey || dateKey.length < 10) return '';
    const [, m, d] = dateKey.slice(0, 10).split('-').map(Number);
    return (!m || !d) ? dateKey : `${d} ${MONTHS_SHORT_TR[m - 1]}`;
  }

  function formatDateTimeTR(isoStr) {
    if (!isoStr) return '';
    const dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return isoStr;
    const p = getIstanbulParts(dt);
    return `${p.day} ${MONTHS_TR[p.month - 1]} ${p.year} · ${p.hour}:${p.minute} (İST)`;
  }

  function formatRelativeIstanbul(isoStr, dateKey) {
    if (!isoStr) return formatShortDayMonth(dateKey);
    const dt = new Date(isoStr);
    if (isNaN(dt.getTime())) return formatShortDayMonth(dateKey);
    const diffMin = Math.floor((Date.now() - dt.getTime()) / 60000);
    const p = getIstanbulParts(dt);
    if (diffMin >= 0 && diffMin < 2) return 'Az önce';
    if (diffMin >= 2 && diffMin < 60) return `${diffMin} dk önce`;
    if (diffMin >= 60 && diffMin < 1440) return `${Math.floor(diffMin / 60)} sa önce · ${p.hour}:${p.minute}`;
    const dk = dateKey || istDateFmt.format(dt);
    if (dk === shiftDateKey(state.today, -1)) return `Dün ${p.hour}:${p.minute}`;
    return `${p.day} ${MONTHS_SHORT_TR[p.month - 1]} · ${p.hour}:${p.minute}`;
  }

  const state = {
    today: getIstanbulDateKey(new Date()),
    theme: localStorage.getItem('yt_takip_theme_v2') || 'ocean',
    settings: { hasApiKey: false, apiKeyMasked: '', myChannelId: '', watchLaterPlaylistId: '', watchLaterPlaylistTitle: '' },
    categories: [],
    channels: [],
    customLists: [],
    videoListMap: {},
    watchLaterIds: new Set(),
    watchLaterCount: 0,
    watchedIds: new Set(),
    selectedChannelId: null,
    selectedChannelCategory: 'Tümü',
    videoTypeFilter: 'all',
    selectedVideoCategory: 'Tümü',
    unwatchedOnly: false,
    allVideos: [],
    filteredVideos: [],
    activeVideoId: null,
    playerOpen: false,
    miniPlayer: false,
    theatreMode: false,
    filterMode: 'today',
    selectedDate: '',
    searchQuery: '',
    sortBy: 'newest',
    sidebarQuery: '',
    editingCategoryChannelId: null,
    addingToListVideo: null,
    newListColor: '#38bdf8',
    bootstrapping: false
  };

  function applyTheme(themeId) {
    const found = THEMES.find((t) => t.id === themeId) || THEMES[0];
    state.theme = found.id;
    document.documentElement.setAttribute('data-theme', found.id);
    try { localStorage.setItem('yt_takip_theme_v2', found.id); } catch (_) {}
    if ($('themeIcon')) $('themeIcon').textContent = found.icon;
    if ($('themeLabel')) $('themeLabel').textContent = found.label;
  }

  function cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === state.theme);
    const next = THEMES[(idx + 1) % THEMES.length];
    applyTheme(next.id);
  }

  function updateIstanbulClock() {
    const now = new Date();
    const p = getIstanbulParts(now);
    const dk = istDateFmt.format(now);
    if (dk !== state.today) state.today = dk;
    const el = $('istanbulClockText');
    if (el) el.textContent = `İstanbul · ${p.hour}:${p.minute} · ${p.day} ${MONTHS_SHORT_TR[p.month - 1]}`;
  }

  function formatViews(views) {
    const n = Number(views) || 0;
    if (n <= 0) return '';
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace('.0', '')} Mn`;
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace('.0', '')} B`;
    return `${n}`;
  }

  function getInitials(name) {
    const parts = (name || 'YT').trim().split(/\s+/);
    return (parts.length >= 2 ? parts[0][0] + parts[1][0] : (name || 'YT').slice(0, 2)).toUpperCase();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function avatarSrc(url) {
    if (!url) return '';
    return url.startsWith('//') ? `https:${url}` : url.trim();
  }

  function renderAvatarHtml(url, title) {
    const src = avatarSrc(url);
    if (!src) return escapeHtml(getInitials(title));
    return `<img src="${escapeHtml(src)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove();" />`;
  }

  function showToast(msg, type = 'info') {
    const el = document.createElement('div');
    el.className = `toast ${type}`;
    el.textContent = msg;
    $('toastContainer').appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.2s';
      setTimeout(() => el.remove(), 220);
    }, 2800);
  }

  async function apiFetch(url, options = {}) {
    return window.LocalBackend.request(url, options);
  }

  function renderBentoStats() {
    const bar = $('bentoStatsBar');
    if (!bar) return;
    const totalToday = state.channels.reduce((s, c) => s + (Number(c.todayTotalCount) || 0), 0);
    const totalUnreadToday = state.channels.reduce((s, c) => s + (Number(c.todayCount) || 0), 0);

    $('bentoTodayVal').textContent = totalToday;
    $('bentoTodaySub').textContent = totalUnreadToday > 0 ? `${totalUnreadToday} izlenmedi` : 'yeni video';
    $('bentoUnwatchedVal').textContent = totalUnreadToday;
    $('bentoWlVal').textContent = state.watchLaterCount;
    $('bentoWlSub').textContent = state.settings.watchLaterPlaylistId ? 'oto aktif' : 'kayıtlı';
    $('bentoListsVal').textContent = state.customLists.length;
  }

  // Zero-touch Auto-Bootstrap on brand-new devices!
  async function autoBootstrapAccountIfNeeded() {
    if (state.bootstrapping || state.channels.length > 0) return false;
    if (!state.settings.hasApiKey || !state.settings.myChannelId) return false;

    state.bootstrapping = true;
    $('emptyState').classList.add('hidden');
    $('loadingStateText').textContent = `${state.settings.myChannelId} kanalların ve İzlenecekler listen otomatik yükleniyor...`;
    $('loadingState').classList.remove('hidden');

    try {
      await apiFetch('/api/youtube/sync-subscriptions', {
        method: 'POST',
        body: JSON.stringify({ username: state.settings.myChannelId, fetchVideos: true })
      });
      await apiFetch('/api/recategorize', { method: 'POST', body: '{}' }).catch(() => {});
      if (state.settings.watchLaterPlaylistId) {
        await apiFetch('/api/watch-later/sync', { method: 'POST', body: JSON.stringify({ force: true }) }).catch(() => {});
      }
      const fresh = await apiFetch('/api/state');
      state.channels = fresh.channels || [];
      state.watchLaterIds = new Set(fresh.watchLaterIds || []);
      state.watchLaterCount = Number(fresh.watchLaterCount) || state.watchLaterIds.size;
      renderSidebar();
      renderBentoStats();
      return state.channels.length > 0;
    } catch (err) {
      showToast(err.message || 'Otomatik kurulum tamamlanamadı', 'error');
      return false;
    } finally {
      state.bootstrapping = false;
      $('loadingStateText').textContent = 'Videolar yükleniyor...';
      $('loadingState').classList.add('hidden');
    }
  }

  async function loadAppState(autoSelect = false) {
    const data = await apiFetch('/api/state');
    state.today = data.today || getIstanbulDateKey(new Date());
    state.settings = data.settings || state.settings;
    state.categories = data.categories || [];
    state.channels = data.channels || [];
    state.customLists = data.customLists || [];
    state.videoListMap = data.videoListMap || {};
    state.watchLaterIds = new Set(data.watchLaterIds || []);
    state.watchLaterCount = Number(data.watchLaterCount) || state.watchLaterIds.size;
    state.watchedIds = new Set(data.watchedIds || []);

    const dot = $('engineDot');
    dot.classList.toggle('api', !!state.settings.hasApiKey);
    $('engineText').textContent = state.settings.myChannelId
      ? `${state.settings.myChannelId} · Bağlı`
      : (state.settings.hasApiKey ? 'YouTube API v3' : 'Canlı YouTube');
    updateAutoSyncLabel();

    $('apiKeyStatusText').textContent = state.settings.hasApiKey
      ? `Otomatik kayıtlı anahtar: ${state.settings.apiKeyMasked}`
      : 'Kayıtlı API anahtarı yok';

    if (state.settings.myChannelId && !$('syncChannelIdInput').value) {
      $('syncChannelIdInput').value = state.settings.myChannelId;
    }

    renderSidebar();
    renderBentoStats();
    updateHeader();
    renderWatchLaterSyncPanel();
    renderCustomListSyncPanel();
    renderWatchLaterSettings();

    if (autoSelect) {
      if (state.channels.length === 0) {
        const bootstrapped = await autoBootstrapAccountIfNeeded();
        if (bootstrapped) {
          await selectChannel('all', true);
          return;
        }
      }

      const savedView = sessionStorage.getItem('yt_takip_view');
      const isSavedCustomList = savedView && savedView.startsWith('list:') && state.customLists.some((l) => `list:${l.id}` === savedView);
      const validView = savedView === 'watch_later' || savedView === 'favorites' || savedView === 'all' ||
        isSavedCustomList || state.channels.some((c) => c.channelId === savedView);
      if (validView) {
        await selectChannel(savedView, savedView === 'watch_later' || isSavedCustomList);
      } else if (state.channels.length > 0) {
        await selectChannel('all', false);
      } else {
        renderNoChannels();
      }
      triggerAutoSync(true, true);
    }
  }

  function updateAutoSyncLabel(isSyncing = false) {
    const dot = $('autoSyncDot');
    const lbl = $('autoSyncLabel');
    if (!dot || !lbl) return;
    dot.classList.toggle('syncing', isSyncing);
    if (isSyncing) {
      lbl.textContent = 'Senkronlanıyor...';
      return;
    }
    const handle = state.settings.myChannelId;
    if (handle) lbl.textContent = `${handle} · Oto Aktif`;
    else lbl.textContent = 'Oto senkron hazır';
  }

  async function triggerAutoSync(force = false, silent = false) {
    const hasLinkedLists = !!state.settings.watchLaterPlaylistId || state.customLists.some((l) => l.playlistId);
    if (!state.settings.myChannelId && !hasLinkedLists && !force) return;
    updateAutoSyncLabel(true);
    try {
      const res = await apiFetch('/api/youtube/auto-sync', { method: 'POST', body: JSON.stringify({ force }) });
      const newSubs = Number(res.addedCount) || 0;
      const removedSubs = Number(res.removedCount) || 0;
      const newWl = Number(res.watchLaterAddedCount) || 0;
      const newListVids = Number(res.listsAddedCount) || 0;

      if (newSubs > 0) {
        const names = (res.added || []).map((c) => c.title).slice(0, 3).join(', ');
        showToast(`Yeni abonelik eklendi: ${names}${newSubs > 3 ? ` (+${newSubs - 3})` : ''}`, 'success');
      }
      if (removedSubs > 0) {
        const names = (res.removed || []).map((c) => c.title).slice(0, 3).join(', ');
        showToast(`Abonelikten çıkıldı, kaldırıldı: ${names}${removedSubs > 3 ? ` (+${removedSubs - 3})` : ''}`, 'info');
      }
      if (newWl > 0) {
        const titles = (res.watchLaterAdded || []).map((v) => v.title).slice(0, 2).join(', ');
        showToast(`Daha Sonra İzle'ye ${newWl} yeni video düştü: ${titles}${newWl > 2 ? ` (+${newWl - 2})` : ''}`, 'success');
      }
      if (newListVids > 0) {
        const first = (res.listsAdded || [])[0];
        showToast(`"${first ? first.listName : 'Liste'}" listesine ${newListVids} yeni video düştü`, 'success');
      }

      if (newSubs > 0 || removedSubs > 0 || newWl > 0 || newListVids > 0) {
        await loadAppState(false);
        const stillExists = ['all', 'favorites', 'watch_later'].includes(state.selectedChannelId) ||
          isCustomListView(state.selectedChannelId) ||
          state.channels.some((c) => c.channelId === state.selectedChannelId);
        if (!stillExists) {
          await selectChannel('all', false);
        } else if ((newSubs > 0 || removedSubs > 0) && (state.selectedChannelId === 'all' || state.selectedChannelId === 'favorites')) {
          await selectChannel(state.selectedChannelId, false);
        } else if (newWl > 0 && state.selectedChannelId === 'watch_later') {
          await selectChannel('watch_later', false);
        } else if (newListVids > 0 && isCustomListView(state.selectedChannelId)) {
          await selectChannel(state.selectedChannelId, false);
        }
      } else if (!silent) {
        showToast('Abonelikler ve tüm listeler güncel', 'info');
      }
    } catch (err) {
      if (!silent) showToast(err.message || 'Kontrol edilemedi', 'error');
    } finally {
      updateAutoSyncLabel(false);
    }
  }

  async function setVideoWatched(video, targetWatched = null, silent = false) {
    if (!video || !video.videoId) return;
    const vid = video.videoId;
    const wasWatched = state.watchedIds.has(vid);
    const nextWatched = targetWatched === null ? !wasWatched : !!targetWatched;
    if (nextWatched === wasWatched) return;

    if (nextWatched) state.watchedIds.add(vid);
    else state.watchedIds.delete(vid);

    if (video.dateKey === state.today && video.channelId) {
      const ch = state.channels.find((c) => c.channelId === video.channelId);
      if (ch) {
        ch.todayCount = Math.max(0, (Number(ch.todayCount) || 0) + (nextWatched ? -1 : 1));
      }
    }

    renderSidebar();
    renderBentoStats();
    updatePlayerWatchedBtn(vid);
    updateMarkAllBtn();
    updateUnwatchedCountBadge();

    if (state.unwatchedOnly && nextWatched) {
      applyFiltersAndRender();
    } else {
      syncWatchedDom(vid, nextWatched);
    }

    try {
      await apiFetch('/api/watched/toggle', {
        method: 'POST',
        body: JSON.stringify({ videoId: vid, watched: nextWatched })
      });
      apiFetch('/api/state').then((st) => {
        state.channels = st.channels || state.channels;
        state.watchedIds = new Set(st.watchedIds || []);
        renderSidebar();
        renderBentoStats();
      }).catch(() => {});
      if (!silent) {
        showToast(nextWatched ? 'İzlendi olarak işaretlendi ✓' : 'İzlenmedi olarak işaretlendi', nextWatched ? 'success' : 'info');
      }
    } catch (err) {
      showToast(err.message || 'Güncellenemedi', 'error');
    }
  }

  function syncWatchedDom(vid, isWatched) {
    document.querySelectorAll(`.video-card[data-video-id="${CSS.escape(vid)}"]`).forEach((card) => {
      card.classList.toggle('watched', isWatched);
      const pill = card.querySelector('.watched-pill');
      if (pill) pill.classList.toggle('hidden', !isWatched);
      const btn = card.querySelector('.card-act-btn[data-watch-id]');
      if (btn) {
        btn.classList.toggle('watched-on', isWatched);
        btn.textContent = isWatched ? '✓' : '○';
        btn.title = isWatched ? 'İzlenmedi olarak işaretle' : 'İzlendi olarak işaretle';
      }
    });
    document.querySelectorAll(`.upnext-item[data-video-id="${CSS.escape(vid)}"]`).forEach((item) => {
      item.classList.toggle('watched', isWatched);
      const mk = item.querySelector('.upnext-watched-mark');
      if (mk) mk.classList.toggle('hidden', !isWatched);
    });
  }

  async function markVisibleAsWatched() {
    const unwatched = state.filteredVideos.filter((v) => !state.watchedIds.has(v.videoId));
    if (unwatched.length === 0) return;

    const vids = unwatched.map((v) => v.videoId);
    unwatched.forEach((v) => {
      state.watchedIds.add(v.videoId);
      if (v.dateKey === state.today && v.channelId) {
        const ch = state.channels.find((c) => c.channelId === v.channelId);
        if (ch) ch.todayCount = Math.max(0, (Number(ch.todayCount) || 0) - 1);
      }
    });

    renderSidebar();
    renderBentoStats();
    applyFiltersAndRender();
    showToast(`${vids.length} video izlendi olarak işaretlendi ✓`, 'success');

    try {
      await apiFetch('/api/watched/mark-many', { method: 'POST', body: JSON.stringify({ videoIds: vids }) });
      const st = await apiFetch('/api/state');
      state.channels = st.channels || state.channels;
      state.watchedIds = new Set(st.watchedIds || []);
      renderSidebar();
      renderBentoStats();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderChannelCategoryPills() {
    const counts = new Map();
    state.channels.forEach((c) => {
      const cat = c.category || 'Genel';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    });
    const sortedCats = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
    if (state.selectedChannelCategory !== 'Tümü' && !counts.has(state.selectedChannelCategory)) {
      state.selectedChannelCategory = 'Tümü';
    }
    $('channelCategoryPills').innerHTML = [
      `<button class="cat-pill ${state.selectedChannelCategory === 'Tümü' ? 'active' : ''}" data-ch-cat="Tümü">Tümü</button>`,
      ...sortedCats.map(([cat, cnt]) =>
        `<button class="cat-pill ${state.selectedChannelCategory === cat ? 'active' : ''}" data-ch-cat="${escapeHtml(cat)}">${escapeHtml(cat)} <span style="opacity:.65">${cnt}</span></button>`
      )
    ].join('');
  }

  function buildChannelRow(ch) {
    const isActive = ch.channelId === state.selectedChannelId;
    const isFav = !!ch.favorite;
    const unread = Number(ch.todayCount) || 0;
    return `
      <div class="channel-row ${isActive ? 'active' : ''}" data-channel-id="${escapeHtml(ch.channelId)}" role="button" tabindex="0">
        <div class="ch-avatar">${renderAvatarHtml(ch.avatar, ch.title)}</div>
        <div class="ch-info">
          <span class="ch-name">${escapeHtml(ch.title)}</span>
          <span class="ch-cat">${escapeHtml(ch.category || 'Genel')}</span>
        </div>
        ${unread > 0 ? `<span class="ch-unread" title="Bugün ${unread} izlenmemiş video">${unread}</span>` : ''}
        <span class="row-actions">
          <button class="row-icon-btn ${isFav ? 'is-fav' : ''}" data-fav-id="${escapeHtml(ch.channelId)}" title="${isFav ? 'Favoriden çıkar' : 'Favoriye ekle'}">${isFav ? '★' : '☆'}</button>
          <button class="row-icon-btn del" data-delete-id="${escapeHtml(ch.channelId)}" title="Kanalı kaldır">✕</button>
        </span>
      </div>
    `;
  }

  function renderSidebar() {
    renderChannelCategoryPills();
    const q = state.sidebarQuery.trim().toLowerCase();
    const cat = state.selectedChannelCategory;

    const filtered = state.channels.filter((ch) => {
      if (cat !== 'Tümü' && (ch.category || 'Genel') !== cat) return false;
      if (q) {
        return (ch.title || '').toLowerCase().includes(q) ||
          (ch.handle || '').toLowerCase().includes(q) ||
          (ch.category || '').toLowerCase().includes(q);
      }
      return true;
    });

    const allFavs = state.channels.filter((c) => c.favorite);
    const visibleFavs = filtered.filter((c) => c.favorite);
    const visibleOthers = filtered.filter((c) => !c.favorite);

    const totalUnread = state.channels.reduce((s, c) => s + (Number(c.todayCount) || 0), 0);
    const favUnread = allFavs.reduce((s, c) => s + (Number(c.todayCount) || 0), 0);

    $('allTodayBadge').textContent = totalUnread;
    $('allTodayBadge').classList.toggle('hidden', totalUnread === 0);
    $('favTodayBadge').textContent = favUnread;
    $('favTodayBadge').classList.toggle('hidden', favUnread === 0);
    $('watchLaterBadge').textContent = state.watchLaterCount;
    $('watchLaterBadge').classList.toggle('hidden', state.watchLaterCount === 0);

    $('allChannelsItem').classList.toggle('active', state.selectedChannelId === 'all');
    $('favFeedItem').classList.toggle('active', state.selectedChannelId === 'favorites');
    $('watchLaterItem').classList.toggle('active', state.selectedChannelId === 'watch_later');

    renderCustomListsSidebar();

    $('favSectionWrap').classList.toggle('hidden', visibleFavs.length === 0);
    $('favCountLabel').textContent = visibleFavs.length;
    $('favChannelList').innerHTML = visibleFavs.map(buildChannelRow).join('');
    if ($('otherChannelsHeading')) {
      $('otherChannelsHeading').classList.toggle('hidden', visibleOthers.length === 0);
    }

    $('channelsHeadingText').textContent = cat === 'Tümü' ? 'Abonelikler' : cat;
    $('channelCountLabel').textContent = filtered.length;
    $('channelList').innerHTML = filtered.length > 0
      ? visibleOthers.map(buildChannelRow).join('')
      : `<div style="padding:14px 8px;color:var(--text-3);font-size:12px;text-align:center;">Kanal bulunamadı</div>`;
  }

  function renderCustomListsSidebar() {
    const container = $('customListsContainer');
    if (!container) return;
    $('customListsCountLabel').textContent = state.customLists.length;

    if (state.customLists.length === 0) {
      container.innerHTML = `<button type="button" class="custom-list-empty-btn" id="emptyCreateListQuickBtn">+ Liste oluştur (örn. Otomotiv, Favoriler)</button>`;
      const qbtn = $('emptyCreateListQuickBtn');
      if (qbtn) qbtn.addEventListener('click', () => openCreateListModal());
      return;
    }

    container.innerHTML = state.customLists.map((l) => {
      const viewId = `list:${l.id}`;
      const isActive = state.selectedChannelId === viewId;
      return `
        <div class="custom-list-row ${isActive ? 'active' : ''}" data-custom-list-id="${escapeHtml(l.id)}" role="button" tabindex="0">
          <span class="custom-list-dot" style="background:${escapeHtml(l.color || '#38bdf8')}"></span>
          <span class="custom-list-name">${escapeHtml(l.name)}</span>
          ${l.playlistId ? '<span class="custom-list-sync-tag" title="YouTube oynatma listesi bağlı">●</span>' : ''}
          <span class="custom-list-count">${Number(l.count) || 0}</span>
          <span class="row-actions">
            <button class="row-icon-btn del" data-delete-list-id="${escapeHtml(l.id)}" title="Listeyi sil">✕</button>
          </span>
        </div>
      `;
    }).join('');
  }

  function renderNoChannels() {
    $('activeChannelTitle').textContent = 'YT Stüdyo';
    $('activeChannelMeta').textContent = 'Başlamak için + simgesiyle kanal ekle';
    $('activeChannelAvatar').textContent = 'YT';
    $('headerCategoryBtn').classList.add('hidden');
    $('toggleHeaderFavBtn').classList.add('hidden');
    $('openChannelYtLink').classList.add('hidden');
    $('markAllWatchedBtn').classList.add('hidden');
    closePlayer();
    $('videosSection').classList.add('hidden');
    $('activeDatesBar').classList.add('hidden');
    $('emptyStateTitle').textContent = 'Henüz kanal eklenmedi';
    $('emptyStateDesc').textContent = 'YouTube kanallarını ekleyerek günlük videolarını İstanbul saatine göre takip edebilirsin.';
    $('emptyStateQuickDates').innerHTML = '';
    $('showAllVideosBtn').classList.add('hidden');
    $('showWeekVideosBtn').classList.add('hidden');
    $('emptyAddChannelBtn').classList.remove('hidden');
    $('emptyState').classList.remove('hidden');
  }

  function isCustomListView(id = state.selectedChannelId) {
    return typeof id === 'string' && id.startsWith('list:');
  }

  function getActiveCustomList() {
    if (!isCustomListView()) return null;
    const lid = state.selectedChannelId.slice(5);
    return state.customLists.find((l) => l.id === lid) || null;
  }

  function closePlayer() {
    state.playerOpen = false;
    state.miniPlayer = false;
    state.activeVideoId = null;
    $('playerSection').classList.add('hidden');
    $('playerSection').classList.remove('mini-mode');
    $('ytPlayerFrame').src = '';
    document.querySelectorAll('.video-card.playing').forEach((c) => c.classList.remove('playing'));
  }

  function toggleMiniPlayer(forceVal = null) {
    if (!state.playerOpen) return;
    state.miniPlayer = forceVal === null ? !state.miniPlayer : !!forceVal;
    $('playerSection').classList.toggle('mini-mode', state.miniPlayer);
    if (state.miniPlayer) {
      state.theatreMode = false;
      $('playerSection').classList.remove('theatre');
    }
  }

  async function selectChannel(channelId, forceRefresh = false) {
    const prev = state.selectedChannelId;
    state.selectedChannelId = channelId;
    try { sessionStorage.setItem('yt_takip_view', channelId); } catch (_) {}
    state.videoTypeFilter = 'all';
    state.selectedVideoCategory = 'Tümü';

    // If switching channels while a video is open in full stage, auto-dock to Mini-Player or close if not playing
    if (prev && prev !== channelId && state.playerOpen && !state.miniPlayer) {
      closePlayer();
    }

    const isCollection = channelId === 'watch_later' || isCustomListView(channelId);
    const wasCollection = prev === 'watch_later' || isCustomListView(prev);
    if (isCollection) state.filterMode = 'all';
    else if (wasCollection && state.filterMode === 'all') state.filterMode = 'today';

    closeMobileSidebar();
    renderSidebar();
    updateHeader();
    renderWatchLaterSyncPanel();
    renderCustomListSyncPanel();

    $('loadingState').classList.remove('hidden');
    $('emptyState').classList.add('hidden');
    $('videosSection').classList.add('hidden');

    try {
      let data;
      if (channelId === 'watch_later') {
        data = await apiFetch(`/api/watch-later${forceRefresh ? '?refresh=1' : ''}`);
      } else if (isCustomListView(channelId)) {
        const lid = channelId.slice(5);
        data = await apiFetch(`/api/lists/${encodeURIComponent(lid)}/videos${forceRefresh ? '?refresh=1' : ''}`);
      } else {
        data = await apiFetch(`/api/channels/${encodeURIComponent(channelId)}/videos${forceRefresh ? '?refresh=1' : ''}`);
      }
      state.allVideos = data.videos || [];

      apiFetch('/api/state').then((st) => {
        state.today = st.today || state.today;
        state.settings = st.settings || state.settings;
        state.channels = st.channels || state.channels;
        state.customLists = st.customLists || state.customLists;
        state.videoListMap = st.videoListMap || state.videoListMap;
        state.watchLaterIds = new Set(st.watchLaterIds || []);
        state.watchLaterCount = Number(st.watchLaterCount) || state.watchLaterIds.size;
        state.watchedIds = new Set(st.watchedIds || []);
        renderSidebar();
        renderBentoStats();
        updateHeader();
        renderWatchLaterSyncPanel();
        renderCustomListSyncPanel();
        renderWatchLaterSettings();
      }).catch(() => {});

      applyFiltersAndRender();

      if (channelId === 'watch_later' && !forceRefresh && state.settings.watchLaterPlaylistId) {
        apiFetch('/api/watch-later/sync', { method: 'POST', body: JSON.stringify({ force: true }) })
          .then(async (res) => {
            if (res && res.addedCount > 0) {
              const titles = (res.added || []).map((v) => v.title).slice(0, 2).join(', ');
              showToast(`Daha Sonra İzle'ye ${res.addedCount} yeni video düştü: ${titles}`, 'success');
              await loadAppState(false);
              if (state.selectedChannelId === 'watch_later') {
                const fresh = await apiFetch('/api/watch-later');
                state.allVideos = fresh.videos || [];
                applyFiltersAndRender();
              }
            }
          })
          .catch(() => {});
      } else if (isCustomListView(channelId) && !forceRefresh) {
        const cl = getActiveCustomList();
        if (cl && cl.playlistId) {
          apiFetch(`/api/lists/${encodeURIComponent(cl.id)}/sync`, { method: 'POST', body: '{}' })
            .then(async (res) => {
              if (res && res.addedCount > 0) {
                showToast(`"${cl.name}" listesine ${res.addedCount} yeni video düştü`, 'success');
                await loadAppState(false);
                if (state.selectedChannelId === channelId) {
                  const fresh = await apiFetch(`/api/lists/${encodeURIComponent(cl.id)}/videos`);
                  state.allVideos = fresh.videos || [];
                  applyFiltersAndRender();
                }
              }
            })
            .catch(() => {});
        }
      }
    } catch (err) {
      showToast(err.message || 'Videolar alınamadı', 'error');
      state.allVideos = [];
      applyFiltersAndRender();
    } finally {
      $('loadingState').classList.add('hidden');
    }
  }

  function updateHeader() {
    const av = $('activeChannelAvatar');
    const title = $('activeChannelTitle');
    const meta = $('activeChannelMeta');
    const catBtn = $('headerCategoryBtn');
    const favBtn = $('toggleHeaderFavBtn');
    const ytLink = $('openChannelYtLink');

    if (state.selectedChannelId === 'all') {
      av.textContent = 'AKŞ';
      title.textContent = state.selectedChannelCategory === 'Tümü' ? 'Tüm Akış' : state.selectedChannelCategory;
      meta.textContent = `${state.channels.length} kanal · ${getFilterLabel()}`;
      catBtn.classList.add('hidden'); favBtn.classList.add('hidden'); ytLink.classList.add('hidden');
      return;
    }

    if (state.selectedChannelId === 'favorites') {
      av.textContent = '★';
      title.textContent = 'Favori Akış';
      meta.textContent = `${state.channels.filter((c) => c.favorite).length} favori kanal · ${getFilterLabel()}`;
      catBtn.classList.add('hidden'); favBtn.classList.add('hidden'); ytLink.classList.add('hidden');
      return;
    }

    if (state.selectedChannelId === 'watch_later') {
      av.textContent = '🕒';
      title.textContent = 'Daha Sonra İzle';
      const wlTitle = state.settings.watchLaterPlaylistTitle || (state.settings.watchLaterPlaylistId ? 'Bağlı Liste' : '');
      meta.textContent = wlTitle
        ? `${state.watchLaterCount} video · Oto senkron: ${wlTitle}`
        : `${state.watchLaterCount} kayıtlı video`;
      catBtn.classList.add('hidden'); favBtn.classList.add('hidden'); ytLink.classList.add('hidden');
      return;
    }

    if (isCustomListView()) {
      const cl = getActiveCustomList();
      if (!cl) return;
      av.innerHTML = `<span style="width:13px;height:13px;border-radius:50%;background:${escapeHtml(cl.color || '#38bdf8')};display:inline-block;"></span>`;
      title.textContent = cl.name;
      meta.textContent = cl.playlistId
        ? `${cl.count || 0} video · Oto senkron: ${cl.playlistTitle || cl.playlistId}`
        : `${cl.count || 0} video · Özel Liste`;
      catBtn.classList.add('hidden'); favBtn.classList.add('hidden'); ytLink.classList.add('hidden');
      return;
    }

    const ch = state.channels.find((c) => c.channelId === state.selectedChannelId);
    if (!ch) return;

    av.innerHTML = renderAvatarHtml(ch.avatar, ch.title);
    title.textContent = ch.title;
    meta.textContent = [ch.subscribers, ch.handle, getFilterLabel()].filter(Boolean).join(' · ');
    catBtn.textContent = `${ch.category || 'Genel'} ▾`;
    catBtn.classList.remove('hidden');
    favBtn.textContent = ch.favorite ? '★' : '☆';
    favBtn.classList.toggle('active', !!ch.favorite);
    favBtn.classList.remove('hidden');
    ytLink.href = ch.url || `https://www.youtube.com/channel/${ch.channelId}`;
    ytLink.classList.remove('hidden');
  }

  function updateMarkAllBtn() {
    const unwatchedCount = state.filteredVideos.filter((v) => !state.watchedIds.has(v.videoId)).length;
    const btn = $('markAllWatchedBtn');
    btn.classList.toggle('hidden', unwatchedCount === 0);
    if (unwatchedCount > 0) btn.textContent = `✓ İzlendi say (${unwatchedCount})`;
  }

  function getFilterLabel() {
    switch (state.filterMode) {
      case 'today': return `Bugün (${formatShortDayMonth(state.today)})`;
      case 'yesterday': return `Dün (${formatShortDayMonth(shiftDateKey(state.today, -1))})`;
      case 'week': return 'Son 7 Gün';
      case 'month': return 'Son 30 Gün';
      case 'all': return 'Tüm Zamanlar';
      case 'date': return state.selectedDate ? formatDateTR(state.selectedDate, true) : 'Belirli Gün';
      default: return '';
    }
  }

  function getDateFilteredVideos() {
    const today = state.today;
    const yesterday = shiftDateKey(today, -1);
    const weekAgo = shiftDateKey(today, -6);
    const monthAgo = shiftDateKey(today, -29);
    const chCatFilter = state.selectedChannelId === 'all' && state.selectedChannelCategory !== 'Tümü' ? state.selectedChannelCategory : null;

    const chCatMap = new Map();
    if (chCatFilter) state.channels.forEach((c) => chCatMap.set(c.channelId, c.category || 'Genel'));

    return state.allVideos.filter((v) => {
      if (chCatFilter && chCatMap.get(v.channelId) !== chCatFilter) return false;
      const dk = v.dateKey || '';
      if (state.filterMode === 'today') return dk === today;
      if (state.filterMode === 'yesterday') return dk === yesterday;
      if (state.filterMode === 'week') return dk >= weekAgo && dk <= today;
      if (state.filterMode === 'month') return dk >= monthAgo && dk <= today;
      if (state.filterMode === 'date' && state.selectedDate) return dk === state.selectedDate;
      return true;
    });
  }

  function renderVideoTypeAndCategoryPills(dateVideos) {
    const seg = $('videoTypeSegment');
    const wrap = $('videoCategoryPills');
    let shortCount = 0;
    let normalCount = 0;
    dateVideos.forEach((v) => {
      if (v.isShort) shortCount++;
      else normalCount++;
    });

    if (seg) {
      $('vtypeAllCount').textContent = dateVideos.length;
      $('vtypeNormalCount').textContent = normalCount;
      $('vtypeShortsCount').textContent = shortCount;
      seg.querySelectorAll('[data-vtype]').forEach((b) => {
        b.classList.toggle('active', b.dataset.vtype === state.videoTypeFilter);
      });
    }

    if (dateVideos.length === 0) {
      wrap.innerHTML = '';
      return;
    }

    const typeFiltered = dateVideos.filter((v) => {
      if (state.videoTypeFilter === 'shorts') return !!v.isShort;
      if (state.videoTypeFilter === 'normal') return !v.isShort;
      return true;
    });

    const catCounts = new Map();
    typeFiltered.forEach((v) => {
      const cat = v.category || 'Genel';
      catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
    });

    const sorted = Array.from(catCounts.entries()).sort((a, b) => b[1] - a[1]);
    if (state.selectedVideoCategory !== 'Tümü' && !catCounts.has(state.selectedVideoCategory)) {
      state.selectedVideoCategory = 'Tümü';
    }

    const pills = [
      `<button class="vcat-pill ${state.selectedVideoCategory === 'Tümü' ? 'active' : ''}" data-vcat="Tümü">Tümü <span class="vcat-count">${typeFiltered.length}</span></button>`
    ];
    sorted.slice(0, 8).forEach(([cat, cnt]) => {
      pills.push(`<button class="vcat-pill ${state.selectedVideoCategory === cat ? 'active' : ''}" data-vcat="${escapeHtml(cat)}">${escapeHtml(cat)} <span class="vcat-count">${cnt}</span></button>`);
    });
    wrap.innerHTML = pills.join('');
  }

  function updateUnwatchedCountBadge(baseList = null) {
    const badge = $('unwatchedCountBadge');
    if (!badge) return;
    const source = baseList || getBaseFilteredVideos();
    const count = source.filter((v) => !state.watchedIds.has(v.videoId)).length;
    badge.textContent = count;
  }

  function getBaseFilteredVideos() {
    const dateVideos = getDateFilteredVideos();
    const q = state.searchQuery.trim().toLowerCase();
    return dateVideos.filter((v) => {
      if (state.videoTypeFilter === 'shorts' && !v.isShort) return false;
      if (state.videoTypeFilter === 'normal' && v.isShort) return false;
      if (state.selectedVideoCategory !== 'Tümü' && (v.category || 'Genel') !== state.selectedVideoCategory) return false;
      if (q) return `${v.title || ''} ${v.channelTitle || ''} ${v.category || ''}`.toLowerCase().includes(q);
      return true;
    });
  }

  function renderActiveDatesStrip() {
    const bar = $('activeDatesBar');
    const list = $('activeDatesList');
    const counts = new Map();
    state.allVideos.forEach((v) => { if (v.dateKey) counts.set(v.dateKey, (counts.get(v.dateKey) || 0) + 1); });
    const dates = Array.from(counts.keys()).sort().reverse().slice(0, 10);
    if (dates.length === 0) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    list.innerHTML = dates.map((dk) => {
      const active = (state.filterMode === 'date' && state.selectedDate === dk) || (state.filterMode === 'today' && dk === state.today);
      const cnt = counts.get(dk) || 0;
      const label = dk === state.today ? `Bugün (${cnt})` : `${formatShortDayMonth(dk)} (${cnt})`;
      return `<button class="date-link-pill ${active ? 'active' : ''}" data-pick-date="${escapeHtml(dk)}">${escapeHtml(label)}</button>`;
    }).join('');
  }

  function applyFiltersAndRender() {
    updateHeader();
    document.querySelectorAll('.seg-btn[data-preset]').forEach((b) => b.classList.toggle('active', b.dataset.preset === state.filterMode));
    $('unwatchedOnlyBtn').classList.toggle('active', state.unwatchedOnly);
    const datePill = $('singleDateInput').closest('.date-picker-pill');
    datePill.classList.toggle('active', state.filterMode === 'date');
    if (state.filterMode !== 'date') $('singleDateInput').value = '';

    renderActiveDatesStrip();
    const dateVideos = getDateFilteredVideos();
    renderVideoTypeAndCategoryPills(dateVideos);

    const baseList = getBaseFilteredVideos();
    updateUnwatchedCountBadge(baseList);

    const list = state.unwatchedOnly
      ? baseList.filter((v) => !state.watchedIds.has(v.videoId))
      : baseList.slice();

    const isSavedCollection = state.selectedChannelId === 'watch_later' || isCustomListView();
    if (state.sortBy === 'oldest') {
      list.sort((a, b) => (isSavedCollection ? (a.savedAt || a.publishedAt || '') : (a.publishedAt || '')).localeCompare(isSavedCollection ? (b.savedAt || b.publishedAt || '') : (b.publishedAt || '')));
    } else if (state.sortBy === 'views') {
      list.sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    } else {
      list.sort((a, b) => (isSavedCollection ? (b.savedAt || b.publishedAt || '') : (b.publishedAt || '')).localeCompare(isSavedCollection ? (a.savedAt || a.publishedAt || '') : (a.publishedAt || '')));
    }

    state.filteredVideos = list;
    updateMarkAllBtn();
    if ($('shufflePlayBtn')) $('shufflePlayBtn').classList.toggle('hidden', list.length === 0);

    if (list.length === 0) {
      if (!state.miniPlayer) closePlayer();
      $('videosSection').classList.add('hidden');
      renderEmptyState();
      return;
    }

    $('emptyState').classList.add('hidden');
    $('videosSection').classList.remove('hidden');

    if (state.playerOpen) {
      $('playerSection').classList.remove('hidden');
      renderUpNextList();
    } else {
      $('playerSection').classList.add('hidden');
    }

    renderVideoGrid();
  }

  function renderEmptyState() {
    $('emptyAddChannelBtn').classList.add('hidden');
    if (state.unwatchedOnly && getDateFilteredVideos().length > 0) {
      $('emptyStateTitle').textContent = 'Bu filtredeki tüm videoları izledin 🎉';
      $('emptyStateDesc').textContent = '"İzlenmeyenler" filtresini kapatarak izlediğin videoları tekrar görebilirsin.';
      $('emptyStateQuickDates').innerHTML = '';
      $('showAllVideosBtn').classList.add('hidden');
      $('showWeekVideosBtn').classList.add('hidden');
      $('emptyState').classList.remove('hidden');
      return;
    }
    if (state.selectedChannelId === 'watch_later' && state.allVideos.length === 0) {
      $('emptyStateTitle').textContent = 'Daha Sonra İzle listen boş';
      $('emptyStateDesc').textContent = state.settings.watchLaterPlaylistId
        ? 'Telefonda bağlı oynatma listene video eklediğinde otomatik buraya düşer. İstersen videolardaki 🕒 simgesini de kullanabilirsin.'
        : 'Yukarıdan YouTube oynatma listeni bağlayarak telefondan eklediklerini otomatik çekebilirsin.';
      $('emptyStateQuickDates').innerHTML = '';
      $('showAllVideosBtn').classList.add('hidden');
      $('showWeekVideosBtn').classList.add('hidden');
      $('emptyState').classList.remove('hidden');
      return;
    }
    if (isCustomListView() && state.allVideos.length === 0) {
      const cl = getActiveCustomList();
      $('emptyStateTitle').textContent = `"${cl ? cl.name : 'Liste'}" henüz boş`;
      $('emptyStateDesc').textContent = 'Yukarıdan bir YouTube oynatma listesi bağlayarak videoları otomatik çekebilir veya herhangi bir videodaki ＋ simgesiyle buraya ekleyebilirsin.';
      $('emptyStateQuickDates').innerHTML = '';
      $('showAllVideosBtn').classList.add('hidden');
      $('showWeekVideosBtn').classList.add('hidden');
      $('emptyState').classList.remove('hidden');
      return;
    }
    if (state.selectedChannelId === 'favorites' && state.channels.filter((c) => c.favorite).length === 0) {
      $('emptyStateTitle').textContent = 'Henüz favori kanalın yok';
      $('emptyStateDesc').textContent = 'Sol menüdeki kanalların yanındaki ☆ simgesine basarak favorilere ekleyebilirsin.';
      $('emptyStateQuickDates').innerHTML = '';
      $('showAllVideosBtn').classList.add('hidden');
      $('showWeekVideosBtn').classList.add('hidden');
      $('emptyState').classList.remove('hidden');
      return;
    }

    $('showAllVideosBtn').classList.remove('hidden');
    $('showWeekVideosBtn').classList.remove('hidden');
    $('emptyStateTitle').textContent = `${getFilterLabel()} için video bulunamadı`;

    const uniqueDates = [];
    state.allVideos.forEach((v) => { if (v.dateKey && !uniqueDates.includes(v.dateKey)) uniqueDates.push(v.dateKey); });
    if (uniqueDates.length > 0) {
      $('emptyStateDesc').textContent = `Son video ${formatDateTR(uniqueDates[0], true)} tarihinde paylaşıldı. Videolu günlerden birini seçebilirsin:`;
      $('emptyStateQuickDates').innerHTML = uniqueDates.slice(0, 6).map((dk) =>
        `<button class="date-link-pill" data-pick-date="${escapeHtml(dk)}">${escapeHtml(formatDateTR(dk, true))}</button>`
      ).join('');
    } else {
      $('emptyStateDesc').textContent = 'Bu filtre için video bulunamadı.';
      $('emptyStateQuickDates').innerHTML = '';
    }
    $('emptyState').classList.remove('hidden');
  }

  function loadVideoInPlayer(video, autoplay = true) {
    if (!video) return;
    state.activeVideoId = video.videoId;
    state.playerOpen = true;
    $('playerSection').classList.remove('hidden');

    if (autoplay) {
      setVideoWatched(video, true, true);
    }

    const origin = encodeURIComponent(window.location.origin);
    const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(video.videoId)}?rel=0&origin=${origin}${autoplay ? '&autoplay=1' : ''}`;
    const frame = $('ytPlayerFrame');
    if (frame.src !== embedUrl) frame.src = embedUrl;

    $('playerTitle').textContent = video.title || 'Video';
    $('miniPlayerTitle').textContent = video.title || 'Oynatılıyor';
    $('playerChannelName').textContent = video.channelTitle || 'YouTube';

    const chObj = state.channels.find((c) => c.channelId === video.channelId);
    const avUrl = video.channelAvatar || (chObj ? chObj.avatar : '');
    const avEl = $('playerChannelAvatar');
    if (avUrl) {
      avEl.innerHTML = renderAvatarHtml(avUrl, video.channelTitle);
      avEl.classList.remove('hidden');
    } else {
      avEl.classList.add('hidden');
    }

    $('playerDate').textContent = formatDateTimeTR(video.publishedAt) || formatDateTR(video.dateKey);
    const vw = formatViews(video.views);
    $('playerViewsWrap').classList.toggle('hidden', !vw);
    $('playerViews').textContent = vw ? `${vw} görüntülenme` : '';

    const catTag = $('playerCategoryTag');
    if (video.category) {
      catTag.textContent = video.isShort ? `⚡ Shorts · ${video.category}` : video.category;
      catTag.classList.remove('hidden');
    } else {
      catTag.classList.add('hidden');
    }

    $('openVideoYtBtn').href = video.url || `https://www.youtube.com/watch?v=${video.videoId}`;
    updatePlayerWatchLaterBtn(video.videoId);
    updatePlayerWatchedBtn(video.videoId);

    const descWrap = $('playerDescWrap');
    const desc = $('playerDescription');
    if (video.description && video.description.trim()) {
      desc.textContent = video.description;
      desc.classList.add('hidden');
      $('toggleDescBtn').textContent = 'Açıklamayı göster';
      descWrap.classList.remove('hidden');
    } else {
      descWrap.classList.add('hidden');
    }

    renderUpNextList();

    const idx = state.filteredVideos.findIndex((v) => v.videoId === video.videoId);
    $('prevVideoBtn').disabled = idx <= 0;
    $('nextVideoBtn').disabled = idx < 0 || idx >= state.filteredVideos.length - 1;

    document.querySelectorAll('.video-card').forEach((c) => c.classList.toggle('playing', c.dataset.videoId === video.videoId));
    document.querySelectorAll('.upnext-item').forEach((i) => i.classList.toggle('playing', i.dataset.videoId === video.videoId));
  }

  function updatePlayerWatchLaterBtn(videoId) {
    const btn = $('playerWatchLaterBtn');
    const saved = state.watchLaterIds.has(videoId);
    btn.classList.toggle('saved', saved);
    btn.textContent = saved ? '✓ Kaydedildi' : '🕒 Kaydet';
  }

  function updatePlayerWatchedBtn(videoId) {
    const btn = $('playerWatchedBtn');
    if (!btn) return;
    const isW = state.watchedIds.has(videoId);
    btn.classList.toggle('is-watched', isW);
    btn.textContent = isW ? '✓ İzlendi' : '○ İzlendi';
  }

  function renderUpNextList() {
    const videos = state.filteredVideos;
    $('upNextCount').textContent = `${videos.length} video`;
    $('upNextList').innerHTML = videos.slice(0, 40).map((v) => {
      const isPlaying = v.videoId === state.activeVideoId;
      const isWatched = state.watchedIds.has(v.videoId);
      const meta = [v.channelTitle, formatRelativeIstanbul(v.publishedAt, v.dateKey)].filter(Boolean).join(' · ');
      return `
        <div class="upnext-item ${isPlaying ? 'playing' : ''} ${isWatched ? 'watched' : ''}" data-video-id="${escapeHtml(v.videoId)}" role="button" tabindex="0">
          <div class="upnext-thumb">
            <img src="${escapeHtml(v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`)}" alt="" loading="lazy" />
            <span class="upnext-watched-mark ${isWatched ? '' : 'hidden'}">✓</span>
            ${v.duration ? `<span class="upnext-dur">${escapeHtml(v.duration)}</span>` : ''}
          </div>
          <div class="upnext-info">
            <div class="upnext-name">${escapeHtml(v.title)}</div>
            <div class="upnext-meta">${escapeHtml(meta)}</div>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderVideoGrid() {
    const videos = state.filteredVideos;
    const typeLabel = state.videoTypeFilter === 'shorts' ? 'Shorts' : state.videoTypeFilter === 'normal' ? 'Normal Videolar' : '';
    const catLabel = state.selectedVideoCategory !== 'Tümü' ? state.selectedVideoCategory : '';
    const cl = getActiveCustomList();
    const baseTitle = state.selectedChannelId === 'watch_later' ? 'Kaydedilen Videolar' : (cl ? cl.name : getFilterLabel());
    const parts = [baseTitle, typeLabel, catLabel].filter(Boolean);
    $('videosSectionTitle').textContent = parts.join(' · ');
    $('videosCountBadge').textContent = `${videos.length} video`;

    $('videoGrid').innerHTML = videos.map((v) => {
      const isPlaying = state.playerOpen && v.videoId === state.activeVideoId;
      const isSaved = state.watchLaterIds.has(v.videoId);
      const isWatched = state.watchedIds.has(v.videoId);
      const inLists = state.videoListMap[v.videoId] || [];
      const chObj = state.channels.find((c) => c.channelId === v.channelId);
      const avUrl = v.channelAvatar || (chObj ? chObj.avatar : '');
      const relTime = formatRelativeIstanbul(v.publishedAt, v.dateKey);
      const viewsStr = formatViews(v.views);
      const subMeta = [relTime, viewsStr ? `${viewsStr} izlenme` : ''].filter(Boolean).join(' · ');

      return `
        <article class="video-card ${isPlaying ? 'playing' : ''} ${isWatched ? 'watched' : ''}" data-video-id="${escapeHtml(v.videoId)}">
          <div class="thumb-box">
            <img src="${escapeHtml(v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`)}" alt="" loading="lazy" />
            <span class="watched-pill ${isWatched ? '' : 'hidden'}">✓ İzlendi</span>
            ${v.isShort ? '<span class="short-tag">⚡ Short</span>' : ''}
            ${v.duration ? `<span class="dur-pill">${escapeHtml(v.duration)}</span>` : ''}
            <div class="thumb-hover-play">
              <div class="play-bubble">
                <svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z" /></svg>
              </div>
            </div>
          </div>
          <div class="card-body">
            <h4 class="card-title">${escapeHtml(v.title)}</h4>
            ${v.category ? `<div class="card-cat-row"><span class="card-cat-tag">${escapeHtml(v.category)}</span></div>` : ''}
            <div class="card-footer">
              <div class="card-ch">
                <div class="card-ch-avatar">${renderAvatarHtml(avUrl, v.channelTitle)}</div>
                <div class="card-ch-meta">
                  <span class="card-ch-name">${escapeHtml(v.channelTitle || '')}</span>
                  <span class="card-date">${escapeHtml(subMeta)}</span>
                </div>
              </div>
              <div class="card-actions">
                <button type="button" class="card-act-btn ${isWatched ? 'watched-on' : ''}" data-watch-id="${escapeHtml(v.videoId)}" title="${isWatched ? 'İzlenmedi yap' : 'İzlendi işaretle'}">${isWatched ? '✓' : '○'}</button>
                <button type="button" class="card-act-btn ${isSaved ? 'saved' : ''}" data-wl-id="${escapeHtml(v.videoId)}" title="${isSaved ? 'Daha Sonra İzle\'den çıkar' : 'Daha Sonra İzle'}">${isSaved ? '✓' : '🕒'}</button>
                <button type="button" class="card-act-btn ${inLists.length > 0 ? 'in-list' : ''}" data-list-vid="${escapeHtml(v.videoId)}" title="${inLists.length > 0 ? 'Özel listelerde kayıtlı' : 'Özel listeye ekle'}">＋</button>
                <a class="card-act-btn" data-ext-watch-id="${escapeHtml(v.videoId)}" href="${escapeHtml(v.url || `https://www.youtube.com/watch?v=${v.videoId}`)}" target="_blank" rel="noopener noreferrer" title="YouTube'da Aç">↗</a>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  async function toggleFavorite(channelId) {
    try {
      const res = await apiFetch(`/api/channels/${encodeURIComponent(channelId)}/favorite`, { method: 'POST', body: '{}' });
      const ch = state.channels.find((c) => c.channelId === channelId);
      if (ch) ch.favorite = res.favorite;
      renderSidebar();
      updateHeader();
      showToast(res.favorite ? `${ch ? ch.title : 'Kanal'} favorilere eklendi ★` : 'Favorilerden çıkarıldı', res.favorite ? 'success' : 'info');
      if (state.selectedChannelId === 'favorites') selectChannel('favorites', false);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function deleteChannel(channelId) {
    const ch = state.channels.find((c) => c.channelId === channelId);
    if (!ch || !confirm(`"${ch.title}" kanalını listeden kaldırmak istiyor musun?`)) return;
    try {
      await apiFetch(`/api/channels/${encodeURIComponent(channelId)}`, { method: 'DELETE' });
      showToast(`${ch.title} kaldırıldı`, 'success');
      await loadAppState(false);
      if (state.selectedChannelId === channelId) {
        if (state.channels.length > 0) await selectChannel('all', false);
        else renderNoChannels();
      } else if (['all', 'favorites'].includes(state.selectedChannelId)) {
        await selectChannel(state.selectedChannelId, false);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleWatchLater(video) {
    if (!video || !video.videoId) return;
    try {
      const chObj = state.channels.find((c) => c.channelId === video.channelId);
      const res = await apiFetch('/api/watch-later/toggle', {
        method: 'POST',
        body: JSON.stringify({ videoId: video.videoId, video: { ...video, channelAvatar: video.channelAvatar || (chObj ? chObj.avatar : '') } })
      });
      state.watchLaterIds = new Set(res.watchLaterIds || []);
      state.watchLaterCount = Number(res.watchLaterCount) || state.watchLaterIds.size;
      renderSidebar();
      renderBentoStats();
      if (state.activeVideoId === video.videoId) updatePlayerWatchLaterBtn(video.videoId);

      if (state.selectedChannelId === 'watch_later' && !res.saved) {
        state.allVideos = state.allVideos.filter((v) => v.videoId !== video.videoId);
        applyFiltersAndRender();
      } else {
        document.querySelectorAll(`.video-card[data-video-id="${CSS.escape(video.videoId)}"] .card-act-btn[data-wl-id]`).forEach((btn) => {
          btn.classList.toggle('saved', res.saved);
          btn.textContent = res.saved ? '✓' : '🕒';
        });
      }
      showToast(res.saved ? 'Daha Sonra İzle\'ye kaydedildi' : 'Listeden çıkarıldı', res.saved ? 'success' : 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderCustomListSyncPanel() {
    const panel = $('customListSyncPanel');
    if (!panel) return;
    const cl = getActiveCustomList();
    panel.classList.toggle('hidden', !cl);
    if (!cl) return;

    const hasPl = !!(cl.playlistId && cl.playlistId.trim());
    $('clConnectedBar').classList.toggle('hidden', !hasPl);
    $('clSetupBar').classList.toggle('hidden', hasPl);
    if (hasPl) {
      const link = $('clLinkedPlaylistLink');
      link.textContent = `${cl.playlistTitle || cl.playlistId} ↗`;
      link.href = `https://www.youtube.com/playlist?list=${encodeURIComponent(cl.playlistId)}`;
    }
  }

  function openCreateListModal() {
    $('newListNameInput').value = '';
    $('newListPlaylistInput').value = '';
    setBoxFeedback($('createListFeedback'), '', '');
    openModal('createListModal');
    setTimeout(() => $('newListNameInput').focus(), 40);
  }

  async function createCustomList(name, color, playlistUrl) {
    const btn = $('createListSubmitBtn');
    const fb = $('createListFeedback');
    btn.disabled = true;
    btn.textContent = playlistUrl ? 'Bağlanıyor...' : 'Oluşturuluyor...';
    setBoxFeedback(fb, '', '');
    try {
      const res = await apiFetch('/api/lists', {
        method: 'POST',
        body: JSON.stringify({ name, color, playlistUrl })
      });
      showToast(
        res.addedCount > 0 ? `"${name}" oluşturuldu ve ${res.addedCount} video çekildi` : `"${name}" listesi oluşturuldu`,
        'success'
      );
      closeModal('createListModal');
      await loadAppState(false);
      if (res.list && res.list.id) await selectChannel(`list:${res.list.id}`, false);
    } catch (err) {
      setBoxFeedback(fb, 'error', err.message || 'Liste oluşturulamadı');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Oluştur';
    }
  }

  async function deleteCustomList(listId) {
    const cl = state.customLists.find((l) => l.id === listId);
    if (!cl || !confirm(`"${cl.name}" listesini silmek istiyor musun?`)) return;
    try {
      await apiFetch(`/api/lists/${encodeURIComponent(listId)}`, { method: 'DELETE' });
      showToast(`"${cl.name}" silindi`, 'info');
      await loadAppState(false);
      if (state.selectedChannelId === `list:${listId}`) {
        await selectChannel('all', false);
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function syncActiveCustomList({ playlistUrl = '', disconnect = false, btnEl = null } = {}) {
    const cl = getActiveCustomList();
    if (!cl) return;
    const orig = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = disconnect ? 'Kesiliyor...' : 'Çekiliyor...'; }
    if ($('clLiveDot')) $('clLiveDot').classList.add('syncing');
    setBoxFeedback($('clPanelFeedback'), '', '');
    try {
      const payload = disconnect ? { disconnect: true } : (playlistUrl ? { playlistUrl } : { force: true });
      const res = await apiFetch(`/api/lists/${encodeURIComponent(cl.id)}/sync`, { method: 'POST', body: JSON.stringify(payload) });
      if (res.disconnected) {
        showToast('YouTube listesi bağlantısı kesildi', 'info');
      } else {
        const msg = res.addedCount > 0
          ? `"${cl.name}" güncellendi: ${res.addedCount} yeni video eklendi.`
          : `"${cl.name}" güncel (${res.totalRemote} video kontrol edildi).`;
        showToast(msg, res.addedCount > 0 ? 'success' : 'info');
        if ($('clPlaylistUrlInput')) $('clPlaylistUrlInput').value = '';
      }
      await loadAppState(false);
      await selectChannel(`list:${cl.id}`, false);
    } catch (err) {
      setBoxFeedback($('clPanelFeedback'), 'error', err.message || 'Senkronlanamadı');
      showToast(err.message || 'Senkronlanamadı', 'error');
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = orig; }
      if ($('clLiveDot')) $('clLiveDot').classList.remove('syncing');
    }
  }

  async function addUrlToActiveCustomList(rawUrl) {
    const cl = getActiveCustomList();
    if (!cl) return;
    const url = (rawUrl || '').trim();
    if (!url) return showToast('YouTube video linki yapıştır', 'error');
    const btn = $('clVideoUrlSubmitBtn');
    btn.disabled = true; btn.textContent = 'Ekleniyor...';
    setBoxFeedback($('clPanelFeedback'), '', '');
    try {
      const res = await apiFetch(`/api/lists/${encodeURIComponent(cl.id)}/add-url`, { method: 'POST', body: JSON.stringify({ url }) });
      $('clVideoUrlInput').value = '';
      showToast(res.isPlaylist ? `Oynatma listesi bağlandı (${res.addedCount} video)` : `"${cl.name}" listesine eklendi`, 'success');
      await loadAppState(false);
      await selectChannel(`list:${cl.id}`, false);
    } catch (err) {
      setBoxFeedback($('clPanelFeedback'), 'error', err.message || 'Eklenemedi');
    } finally {
      btn.disabled = false; btn.textContent = 'Ekle';
    }
  }

  function openAddToListModal(video) {
    if (!video || !video.videoId) return;
    state.addingToListVideo = video;
    $('addToListSubtitle').textContent = video.title || 'Video';
    $('quickCreateListName').value = '';
    renderAddToListChoices();
    openModal('addToListModal');
  }

  function renderAddToListChoices() {
    const v = state.addingToListVideo;
    const wrap = $('addToListChoices');
    if (!v || !wrap) return;
    const assigned = new Set(state.videoListMap[v.videoId] || []);

    if (state.customLists.length === 0) {
      wrap.innerHTML = `<div class="hint" style="text-align:center;padding:10px;">Henüz özel listen yok. Aşağıdan hemen bir tane oluşturabilirsin (örn. Otomotiv).</div>`;
      return;
    }

    wrap.innerHTML = state.customLists.map((l) => {
      const checked = assigned.has(l.id);
      return `
        <button type="button" class="list-picker-row ${checked ? 'checked' : ''}" data-toggle-list-id="${escapeHtml(l.id)}">
          <span class="list-picker-left">
            <span class="custom-list-dot" style="background:${escapeHtml(l.color || '#38bdf8')}"></span>
            <span>${escapeHtml(l.name)}</span>
          </span>
          <span class="list-picker-check">${checked ? '✓' : ''}</span>
        </button>
      `;
    }).join('');
  }

  async function toggleVideoInCustomList(listId, video) {
    if (!video || !video.videoId) return;
    try {
      const chObj = state.channels.find((c) => c.channelId === video.channelId);
      const res = await apiFetch(`/api/lists/${encodeURIComponent(listId)}/toggle-video`, {
        method: 'POST',
        body: JSON.stringify({ videoId: video.videoId, video: { ...video, channelAvatar: video.channelAvatar || (chObj ? chObj.avatar : '') } })
      });
      const cl = state.customLists.find((l) => l.id === listId);
      const listName = cl ? cl.name : 'Liste';
      const arr = new Set(state.videoListMap[video.videoId] || []);
      if (res.saved) arr.add(listId);
      else arr.delete(listId);
      state.videoListMap[video.videoId] = Array.from(arr);
      if (cl) cl.count = res.count;

      renderSidebar();
      renderBentoStats();
      renderAddToListChoices();
      document.querySelectorAll(`.video-card[data-video-id="${CSS.escape(video.videoId)}"] .card-act-btn[data-list-vid]`).forEach((btn) => {
        btn.classList.toggle('in-list', arr.size > 0);
      });

      if (state.selectedChannelId === `list:${listId}` && !res.saved) {
        state.allVideos = state.allVideos.filter((x) => x.videoId !== video.videoId);
        applyFiltersAndRender();
      }
      showToast(res.saved ? `"${listName}" listesine eklendi` : `"${listName}" listesinden çıkarıldı`, res.saved ? 'success' : 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function renderWatchLaterSyncPanel() {
    const panel = $('watchLaterSyncPanel');
    if (!panel) return;
    const isWlView = state.selectedChannelId === 'watch_later';
    panel.classList.toggle('hidden', !isWlView);
    if (!isWlView) return;

    const pid = (state.settings.watchLaterPlaylistId || '').trim();
    const ptitle = (state.settings.watchLaterPlaylistTitle || '').trim() || pid;
    const hasPlaylist = !!pid;

    $('wlConnectedBar').classList.toggle('hidden', !hasPlaylist);
    $('wlSetupCard').classList.toggle('hidden', hasPlaylist);

    if (hasPlaylist) {
      const link = $('wlLinkedPlaylistLink');
      link.textContent = `${ptitle} ↗`;
      link.href = `https://www.youtube.com/playlist?list=${encodeURIComponent(pid)}`;
    }
  }

  function renderWatchLaterSettings() {
    const pid = (state.settings.watchLaterPlaylistId || '').trim();
    const ptitle = (state.settings.watchLaterPlaylistTitle || '').trim() || pid;
    const box = $('wlSettingsConnectedBox');
    if (!box) return;
    box.classList.toggle('hidden', !pid);
    if (pid) {
      $('wlSettingsConnectedTitle').textContent = `Bağlı Liste: ${ptitle}`;
      $('wlSettingsConnectedId').textContent = `ID: ${pid} · Telefondan eklenen videolar otomatik senkronlanır`;
    }
  }

  function setBoxFeedback(el, type, text) {
    if (!el) return;
    if (!text) {
      el.classList.add('hidden');
      el.textContent = '';
      return;
    }
    el.className = `feedback-box ${type}`;
    el.textContent = text;
    el.classList.remove('hidden');
  }

  async function syncWatchLaterPlaylist({ playlistUrl = '', disconnect = false, feedbackEl = null, btnEl = null } = {}) {
    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = disconnect ? 'Kesiliyor...' : 'Çekiliyor...'; }
    if ($('wlLiveDot')) $('wlLiveDot').classList.add('syncing');
    if (feedbackEl) setBoxFeedback(feedbackEl, '', '');

    try {
      const payload = disconnect ? { disconnect: true } : (playlistUrl ? { playlistUrl } : { force: true });
      const res = await apiFetch('/api/watch-later/sync', { method: 'POST', body: JSON.stringify(payload) });

      if (res.disconnected) {
        showToast('Oynatma listesi bağlantısı kesildi', 'info');
        setBoxFeedback(feedbackEl, 'success', 'Oynatma listesi bağlantısı kaldırıldı.');
      } else {
        const msg = res.addedCount > 0
          ? `"${res.playlistTitle}" senkronlandı: ${res.addedCount} yeni video eklendi.`
          : `"${res.playlistTitle}" güncel (${res.totalRemote} video).`;
        showToast(msg, res.addedCount > 0 ? 'success' : 'info');
        setBoxFeedback(feedbackEl, 'success', msg);
        if ($('wlPlaylistQuickInput')) $('wlPlaylistQuickInput').value = '';
        if ($('wlSettingsInput')) $('wlSettingsInput').value = '';
      }

      await loadAppState(false);
      if (state.selectedChannelId === 'watch_later') {
        await selectChannel('watch_later', false);
      }
    } catch (err) {
      const msg = err.message || 'Oynatma listesi senkronlanamadı';
      showToast(msg, 'error');
      setBoxFeedback(feedbackEl, 'error', msg);
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = origText; }
      if ($('wlLiveDot')) $('wlLiveDot').classList.remove('syncing');
    }
  }

  async function discoverMyPlaylists(containerEl, feedbackEl, btnEl) {
    const origText = btnEl ? btnEl.textContent : '';
    if (btnEl) { btnEl.disabled = true; btnEl.textContent = 'Listeler aranıyor...'; }
    setBoxFeedback(feedbackEl, '', '');
    containerEl.innerHTML = '';
    containerEl.classList.add('hidden');

    try {
      const res = await apiFetch('/api/youtube/my-playlists');
      const playlists = res.playlists || [];
      if (playlists.length === 0) {
        setBoxFeedback(
          feedbackEl,
          'error',
          `${state.settings.myChannelId || 'Kanalında'} herkese açık oynatma listesi bulunamadı. 'Liste Dışı' listen varsa linkini direkt yukarı yapıştırabilirsin.`
        );
        return;
      }

      containerEl.innerHTML = playlists.map((p) => `
        <button type="button" class="wl-playlist-chip" data-connect-playlist="${escapeHtml(p.playlistId)}">
          <span>📋 ${escapeHtml(p.title)}</span>
          ${p.itemCount ? `<span class="wl-playlist-chip-count">${p.itemCount} video</span>` : ''}
        </button>
      `).join('');
      containerEl.classList.remove('hidden');

      containerEl.querySelectorAll('[data-connect-playlist]').forEach((chip) => {
        chip.addEventListener('click', () => {
          syncWatchLaterPlaylist({ playlistUrl: chip.dataset.connectPlaylist, feedbackEl, btnEl: chip });
        });
      });
    } catch (err) {
      setBoxFeedback(feedbackEl, 'error', err.message || 'Oynatma listeleri alınamadı');
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.textContent = origText; }
    }
  }

  async function addWatchLaterVideoUrl(rawUrl) {
    const url = (rawUrl || '').trim();
    if (!url) return showToast('YouTube video veya liste linki yapıştır', 'error');
    const btn = $('wlVideoUrlSubmitBtn');
    const feedback = $('wlPanelFeedback');
    btn.disabled = true;
    btn.textContent = 'Ekleniyor...';
    setBoxFeedback(feedback, '', '');

    try {
      const res = await apiFetch('/api/watch-later/add-url', { method: 'POST', body: JSON.stringify({ url }) });
      $('wlVideoUrlInput').value = '';
      if (res.isPlaylist) {
        const msg = `"${res.playlistTitle}" oynatma listesi bağlandı (${res.addedCount} yeni video eklendi)!`;
        showToast(msg, 'success');
        setBoxFeedback(feedback, 'success', msg);
      } else {
        const title = res.video ? res.video.title : 'Video';
        showToast(res.alreadyExists ? `Zaten listedeydi, en üste taşındı: ${title}` : `Eklendi: ${title}`, 'success');
      }
      await loadAppState(false);
      if (state.selectedChannelId === 'watch_later') {
        await selectChannel('watch_later', false);
      }
    } catch (err) {
      showToast(err.message || 'Video eklenemedi', 'error');
      setBoxFeedback(feedback, 'error', err.message || 'Video eklenemedi');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Listeye Ekle';
    }
  }

  async function importWatchLaterCsv(file) {
    const feedback = $('wlSettingsFeedback');
    setBoxFeedback(feedback, '', '');
    try {
      showToast('Daha Sonra İzle CSV yükleniyor...', 'info');
      const res = await apiFetch('/api/watch-later/import-csv', {
        method: 'POST',
        body: JSON.stringify({ csv: await file.text() })
      });
      const msg = `${res.totalFound} video bulundu, ${res.added} yeni video Daha Sonra İzle'ye eklendi.`;
      showToast(msg, 'success');
      setBoxFeedback(feedback, 'success', msg);
      await loadAppState(false);
      if (state.selectedChannelId === 'watch_later') await selectChannel('watch_later', false);
    } catch (err) {
      showToast(err.message, 'error');
      setBoxFeedback(feedback, 'error', err.message);
    }
  }

  function openCategoryModal(channelId) {
    const ch = state.channels.find((c) => c.channelId === channelId);
    if (!ch) return;
    state.editingCategoryChannelId = channelId;
    $('categoryModalSubtitle').textContent = `"${ch.title}" için kategori seç veya yeni ad yaz`;
    $('customCategoryInput').value = '';
    const allCats = Array.from(new Set([...state.categories, ...state.channels.map((c) => c.category).filter(Boolean)]));
    $('categoryChoices').innerHTML = allCats.map((cat) =>
      `<button type="button" class="cat-choice-btn ${ch.category === cat ? 'active' : ''}" data-pick-ch-cat="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`
    ).join('');
    openModal('categoryModal');
  }

  async function saveChannelCategory(channelId, category) {
    try {
      await apiFetch(`/api/channels/${encodeURIComponent(channelId)}/category`, { method: 'POST', body: JSON.stringify({ category }) });
      const ch = state.channels.find((c) => c.channelId === channelId);
      if (ch) ch.category = category;
      renderSidebar();
      updateHeader();
      closeModal('categoryModal');
      showToast(`Kategori "${category}" olarak güncellendi`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function searchChannelsToAdd(query) {
    const q = (query || '').trim();
    if (!q) return;
    $('searchResultsLoading').classList.remove('hidden');
    $('searchResultsList').innerHTML = '';
    try {
      const data = await apiFetch(`/api/youtube/search-channels?q=${encodeURIComponent(q)}`);
      const results = data.results || [];
      if (results.length === 0) {
        $('searchResultsList').innerHTML = `<div class="hint" style="text-align:center;padding:14px;">Sonuç bulunamadı.</div>`;
        return;
      }
      const existing = new Set(state.channels.map((c) => c.channelId));
      $('searchResultsList').innerHTML = results.map((r, i) => `
        <div class="sr-row">
          <div class="ch-avatar">${renderAvatarHtml(r.avatar, r.title)}</div>
          <div class="sr-info">
            <div class="sr-name">${escapeHtml(r.title)}</div>
            <div class="sr-sub">${escapeHtml([r.handle, r.subscribers].filter(Boolean).join(' · '))}</div>
          </div>
          <button type="button" class="btn btn-sm ${existing.has(r.channelId) ? 'btn-subtle' : 'btn-primary'}" data-add-i="${i}" ${existing.has(r.channelId) ? 'disabled' : ''}>
            ${existing.has(r.channelId) ? 'Eklendi' : 'Ekle'}
          </button>
        </div>
      `).join('');
      $('searchResultsList').querySelectorAll('[data-add-i]').forEach((btn) => {
        btn.addEventListener('click', () => addChannel(results[Number(btn.dataset.addI)], btn));
      });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      $('searchResultsLoading').classList.add('hidden');
    }
  }

  async function addChannel(payload, btn = null) {
    if (btn) { btn.disabled = true; btn.textContent = '...'; }
    try {
      const res = await apiFetch('/api/channels', { method: 'POST', body: JSON.stringify(payload) });
      showToast(`${res.channel.title} eklendi`, 'success');
      await loadAppState(false);
      await selectChannel(res.channel.channelId, false);
      closeModal('addChannelModal');
    } catch (err) {
      showToast(err.message, 'error');
      if (btn) { btn.disabled = false; btn.textContent = 'Ekle'; }
    }
  }

  function shufflePlay() {
    const pool = state.filteredVideos.filter((v) => !state.watchedIds.has(v.videoId));
    const list = pool.length > 0 ? pool : state.filteredVideos;
    if (list.length === 0) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    toggleMiniPlayer(false);
    loadVideoInPlayer(pick, true);
    $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    showToast(`Rastgele açıldı: ${pick.title.slice(0, 48)}`, 'info');
  }

  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }
  function openMobileSidebar() { $('sidebar').classList.add('open'); $('sidebarBackdrop').classList.remove('hidden'); }
  function closeMobileSidebar() { $('sidebar').classList.remove('open'); $('sidebarBackdrop').classList.add('hidden'); }
  function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.tab-panel').forEach((p) => { p.classList.toggle('hidden', p.id !== tabId); p.classList.toggle('active', p.id === tabId); });
  }

  function bindEvents() {
    $('themeCycleBtn').addEventListener('click', cycleTheme);

    $('bentoTodayBtn').addEventListener('click', async () => {
      state.filterMode = 'today';
      state.unwatchedOnly = false;
      if (state.selectedChannelId !== 'all') await selectChannel('all', false);
      else applyFiltersAndRender();
    });
    $('bentoUnwatchedBtn').addEventListener('click', async () => {
      state.filterMode = 'today';
      state.unwatchedOnly = true;
      if (state.selectedChannelId !== 'all') await selectChannel('all', false);
      else applyFiltersAndRender();
    });
    $('bentoWlBtn').addEventListener('click', () => selectChannel('watch_later', false));
    $('bentoListsBtn').addEventListener('click', () => {
      if (state.customLists.length > 0) selectChannel(`list:${state.customLists[0].id}`, false);
      else openCreateListModal();
    });

    $('shufflePlayBtn').addEventListener('click', shufflePlay);

    $('channelSearchInput').addEventListener('input', (e) => { state.sidebarQuery = e.target.value; renderSidebar(); });
    $('channelCategoryPills').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-ch-cat]');
      if (!pill) return;
      state.selectedChannelCategory = pill.dataset.chCat;
      renderSidebar();
      if (state.selectedChannelId === 'all') applyFiltersAndRender();
    });

    $('allChannelsItem').addEventListener('click', () => selectChannel('all', false));
    $('favFeedItem').addEventListener('click', () => selectChannel('favorites', false));
    $('watchLaterItem').addEventListener('click', () => selectChannel('watch_later', false));

    function bindCollapse(btnId, bodyId, storageKey) {
      const btn = $(btnId);
      const body = $(bodyId);
      if (!btn || !body) return;
      const saved = localStorage.getItem(storageKey);
      if (saved === '1') {
        btn.setAttribute('aria-expanded', 'false');
        body.classList.add('collapsed');
      }
      btn.addEventListener('click', () => {
        const collapsed = body.classList.toggle('collapsed');
        btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        try { localStorage.setItem(storageKey, collapsed ? '1' : '0'); } catch (_) {}
      });
    }
    bindCollapse('toggleListsSectionBtn', 'customListsBody', 'yt_collapse_lists');
    bindCollapse('toggleSubsSectionBtn', 'subsSectionBody', 'yt_collapse_subs');

    $('openCreateListModalBtn').addEventListener('click', openCreateListModal);
    $('customListsContainer').addEventListener('click', (e) => {
      const del = e.target.closest('[data-delete-list-id]');
      if (del) { e.stopPropagation(); deleteCustomList(del.dataset.deleteListId); return; }
      const row = e.target.closest('[data-custom-list-id]');
      if (row) selectChannel(`list:${row.dataset.customListId}`, false);
    });
    $('listColorPicker').addEventListener('click', (e) => {
      const dot = e.target.closest('[data-color]');
      if (!dot) return;
      state.newListColor = dot.dataset.color;
      $('listColorPicker').querySelectorAll('.color-dot').forEach((d) => d.classList.toggle('active', d === dot));
    });
    $('createListForm').addEventListener('submit', (e) => {
      e.preventDefault();
      createCustomList($('newListNameInput').value.trim(), state.newListColor, $('newListPlaylistInput').value.trim());
    });

    $('clSyncNowBtn').addEventListener('click', () => syncActiveCustomList({ btnEl: $('clSyncNowBtn') }));
    $('clDisconnectPlaylistBtn').addEventListener('click', () => syncActiveCustomList({ disconnect: true, btnEl: $('clDisconnectPlaylistBtn') }));
    $('clLinkPlaylistForm').addEventListener('submit', (e) => {
      e.preventDefault();
      syncActiveCustomList({ playlistUrl: $('clPlaylistUrlInput').value.trim(), btnEl: $('clLinkPlaylistBtn') });
    });
    $('clToggleAddUrlBtn').addEventListener('click', () => {
      const hidden = $('clAddUrlForm').classList.toggle('hidden');
      if (!hidden) $('clVideoUrlInput').focus();
    });
    $('clSetupAddUrlBtn').addEventListener('click', () => {
      const hidden = $('clAddUrlForm').classList.toggle('hidden');
      if (!hidden) $('clVideoUrlInput').focus();
    });
    $('clAddUrlCloseBtn').addEventListener('click', () => $('clAddUrlForm').classList.add('hidden'));
    $('clAddUrlForm').addEventListener('submit', (e) => {
      e.preventDefault();
      addUrlToActiveCustomList($('clVideoUrlInput').value);
    });

    $('addToListChoices').addEventListener('click', (e) => {
      const row = e.target.closest('[data-toggle-list-id]');
      if (row && state.addingToListVideo) {
        toggleVideoInCustomList(row.dataset.toggleListId, state.addingToListVideo);
      }
    });
    $('quickCreateAndAddForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = $('quickCreateListName').value.trim();
      if (!name || !state.addingToListVideo) return;
      try {
        const res = await apiFetch('/api/lists', { method: 'POST', body: JSON.stringify({ name, color: '#38bdf8' }) });
        await loadAppState(false);
        if (res.list && res.list.id) {
          await toggleVideoInCustomList(res.list.id, state.addingToListVideo);
          $('quickCreateListName').value = '';
        }
      } catch (err) { showToast(err.message, 'error'); }
    });

    function onChannelListClick(e) {
      const favBtn = e.target.closest('[data-fav-id]');
      if (favBtn) { e.stopPropagation(); toggleFavorite(favBtn.dataset.favId); return; }
      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) { e.stopPropagation(); deleteChannel(delBtn.dataset.deleteId); return; }
      const row = e.target.closest('[data-channel-id]');
      if (row) selectChannel(row.dataset.channelId, false);
    }
    $('channelList').addEventListener('click', onChannelListClick);
    $('favChannelList').addEventListener('click', onChannelListClick);

    $('toggleHeaderFavBtn').addEventListener('click', () => {
      if (state.selectedChannelId && !['all', 'favorites', 'watch_later'].includes(state.selectedChannelId) && !isCustomListView()) {
        toggleFavorite(state.selectedChannelId);
      }
    });
    $('headerCategoryBtn').addEventListener('click', () => {
      if (state.selectedChannelId && !['all', 'favorites', 'watch_later'].includes(state.selectedChannelId) && !isCustomListView()) {
        openCategoryModal(state.selectedChannelId);
      }
    });
    $('markAllWatchedBtn').addEventListener('click', markVisibleAsWatched);

    $('categoryChoices').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-pick-ch-cat]');
      if (btn && state.editingCategoryChannelId) saveChannelCategory(state.editingCategoryChannelId, btn.dataset.pickChCat);
    });
    $('customCategoryForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const val = $('customCategoryInput').value.trim();
      if (val && state.editingCategoryChannelId) saveChannelCategory(state.editingCategoryChannelId, val);
    });

    document.querySelectorAll('.seg-btn[data-preset]').forEach((b) => b.addEventListener('click', () => { state.filterMode = b.dataset.preset; applyFiltersAndRender(); }));
    $('videoTypeSegment').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vtype]');
      if (!btn) return;
      state.videoTypeFilter = btn.dataset.vtype;
      applyFiltersAndRender();
    });
    $('singleDateInput').addEventListener('change', (e) => {
      if (e.target.value) { state.filterMode = 'date'; state.selectedDate = e.target.value; }
      else { state.filterMode = 'today'; state.selectedDate = ''; }
      applyFiltersAndRender();
    });
    document.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-date]');
      if (!pick) return;
      state.filterMode = 'date'; state.selectedDate = pick.dataset.pickDate;
      $('singleDateInput').value = state.selectedDate;
      applyFiltersAndRender();
    });

    $('videoCategoryPills').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-vcat]');
      if (!pill) return;
      state.selectedVideoCategory = pill.dataset.vcat;
      applyFiltersAndRender();
    });

    $('unwatchedOnlyBtn').addEventListener('click', () => {
      state.unwatchedOnly = !state.unwatchedOnly;
      applyFiltersAndRender();
    });

    $('videoSearchInput').addEventListener('input', (e) => { state.searchQuery = e.target.value; applyFiltersAndRender(); });
    $('sortSelect').addEventListener('change', (e) => { state.sortBy = e.target.value; applyFiltersAndRender(); });

    $('showAllVideosBtn').addEventListener('click', () => { state.filterMode = 'all'; applyFiltersAndRender(); });
    $('showWeekVideosBtn').addEventListener('click', () => { state.filterMode = 'week'; applyFiltersAndRender(); });
    $('emptyAddChannelBtn').addEventListener('click', () => { openModal('addChannelModal'); $('ytSearchInput').focus(); });

    $('refreshChannelBtn').addEventListener('click', () => {
      if (!state.selectedChannelId) return;
      showToast('Güncelleniyor...', 'info');
      selectChannel(state.selectedChannelId, true);
    });
    $('refreshAllBtn').addEventListener('click', async () => {
      if (state.channels.length === 0) return;
      showToast('Tüm kanallar yenileniyor...', 'info');
      await selectChannel(state.selectedChannelId || 'all', true);
      showToast('Güncellendi', 'success');
    });

    $('upNextList').addEventListener('click', (e) => {
      const item = e.target.closest('.upnext-item');
      if (!item) return;
      const v = state.filteredVideos.find((x) => x.videoId === item.dataset.videoId);
      if (v) loadVideoInPlayer(v, true);
    });

    $('manualSyncNowBtn').addEventListener('click', () => triggerAutoSync(true, false));
    setInterval(() => {
      const hasLinked = !!state.settings.watchLaterPlaylistId || state.customLists.some((l) => l.playlistId);
      if (!document.hidden && (state.settings.myChannelId || hasLinked)) {
        triggerAutoSync(false, true);
      }
    }, 30000);
    document.addEventListener('visibilitychange', () => {
      const hasLinked = !!state.settings.watchLaterPlaylistId || state.customLists.some((l) => l.playlistId);
      if (!document.hidden && (state.settings.myChannelId || hasLinked)) {
        triggerAutoSync(true, true);
      }
    });

    $('wlQuickConnectForm').addEventListener('submit', (e) => {
      e.preventDefault();
      syncWatchLaterPlaylist({
        playlistUrl: $('wlPlaylistQuickInput').value.trim(),
        feedbackEl: $('wlPanelFeedback'),
        btnEl: $('wlConnectQuickBtn')
      });
    });
    $('wlSyncNowBtn').addEventListener('click', () => {
      syncWatchLaterPlaylist({ feedbackEl: $('wlPanelFeedback'), btnEl: $('wlSyncNowBtn') });
    });
    $('wlOpenSettingsBtn').addEventListener('click', () => {
      openModal('settingsModal');
      switchTab('tabWatchLater');
    });
    $('wlToggleQuickAddBtn').addEventListener('click', () => {
      const form = $('wlQuickAddForm');
      const hidden = form.classList.toggle('hidden');
      if (!hidden) $('wlVideoUrlInput').focus();
    });
    $('wlSetupToggleVideoBtn').addEventListener('click', () => {
      const form = $('wlQuickAddForm');
      const hidden = form.classList.toggle('hidden');
      if (!hidden) $('wlVideoUrlInput').focus();
    });
    $('wlQuickAddCloseBtn').addEventListener('click', () => $('wlQuickAddForm').classList.add('hidden'));
    $('wlQuickAddForm').addEventListener('submit', (e) => {
      e.preventDefault();
      addWatchLaterVideoUrl($('wlVideoUrlInput').value);
    });
    $('wlDiscoverQuickBtn').addEventListener('click', () => {
      discoverMyPlaylists($('wlQuickDiscoveredList'), $('wlPanelFeedback'), $('wlDiscoverQuickBtn'));
    });

    $('wlSettingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      syncWatchLaterPlaylist({
        playlistUrl: $('wlSettingsInput').value.trim(),
        feedbackEl: $('wlSettingsFeedback'),
        btnEl: $('wlSettingsSaveBtn')
      });
    });
    $('wlSettingsSyncNowBtn').addEventListener('click', () => {
      syncWatchLaterPlaylist({ feedbackEl: $('wlSettingsFeedback'), btnEl: $('wlSettingsSyncNowBtn') });
    });
    $('wlSettingsDisconnectBtn').addEventListener('click', () => {
      syncWatchLaterPlaylist({ disconnect: true, feedbackEl: $('wlSettingsFeedback'), btnEl: $('wlSettingsDisconnectBtn') });
    });
    $('wlDiscoverSettingsBtn').addEventListener('click', () => {
      discoverMyPlaylists($('wlSettingsDiscoveredList'), $('wlSettingsFeedback'), $('wlDiscoverSettingsBtn'));
    });

    $('pickWlCsvBtn').addEventListener('click', () => $('wlCsvFileInput').click());
    $('wlCsvFileInput').addEventListener('change', (e) => { if (e.target.files[0]) importWatchLaterCsv(e.target.files[0]); });
    const wlDz = $('wlCsvDropzone');
    wlDz.addEventListener('dragover', (e) => { e.preventDefault(); wlDz.classList.add('dragover'); });
    wlDz.addEventListener('dragleave', () => wlDz.classList.remove('dragover'));
    wlDz.addEventListener('drop', (e) => {
      e.preventDefault();
      wlDz.classList.remove('dragover');
      if (e.dataTransfer.files[0]) importWatchLaterCsv(e.dataTransfer.files[0]);
    });

    $('videoGrid').addEventListener('click', (e) => {
      const watchBtn = e.target.closest('[data-watch-id]');
      if (watchBtn) {
        e.stopPropagation();
        const v = state.filteredVideos.find((x) => x.videoId === watchBtn.dataset.watchId) || state.allVideos.find((x) => x.videoId === watchBtn.dataset.watchId);
        if (v) setVideoWatched(v, null, false);
        return;
      }
      const wl = e.target.closest('[data-wl-id]');
      if (wl) {
        e.stopPropagation();
        const v = state.filteredVideos.find((x) => x.videoId === wl.dataset.wlId) || state.allVideos.find((x) => x.videoId === wl.dataset.wlId);
        if (v) toggleWatchLater(v);
        return;
      }
      const listBtn = e.target.closest('[data-list-vid]');
      if (listBtn) {
        e.stopPropagation();
        const v = state.filteredVideos.find((x) => x.videoId === listBtn.dataset.listVid) || state.allVideos.find((x) => x.videoId === listBtn.dataset.listVid);
        if (v) openAddToListModal(v);
        return;
      }
      const extLink = e.target.closest('[data-ext-watch-id]');
      if (extLink) {
        e.stopPropagation();
        const v = state.filteredVideos.find((x) => x.videoId === extLink.dataset.extWatchId);
        if (v) setVideoWatched(v, true, true);
        return;
      }
      const card = e.target.closest('.video-card');
      if (!card) return;
      const v = state.filteredVideos.find((x) => x.videoId === card.dataset.videoId);
      if (v) {
        loadVideoInPlayer(v, true);
        if (!state.miniPlayer) {
          $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    });

    // Player & Dock / Mini-Player Controls
    $('prevVideoBtn').addEventListener('click', () => {
      const i = state.filteredVideos.findIndex((v) => v.videoId === state.activeVideoId);
      if (i > 0) loadVideoInPlayer(state.filteredVideos[i - 1], true);
    });
    $('nextVideoBtn').addEventListener('click', () => {
      const i = state.filteredVideos.findIndex((v) => v.videoId === state.activeVideoId);
      if (i >= 0 && i < state.filteredVideos.length - 1) loadVideoInPlayer(state.filteredVideos[i + 1], true);
    });
    $('playerWatchedBtn').addEventListener('click', () => {
      const v = state.filteredVideos.find((x) => x.videoId === state.activeVideoId) || state.allVideos.find((x) => x.videoId === state.activeVideoId);
      if (v) setVideoWatched(v, null, false);
    });
    $('playerWatchLaterBtn').addEventListener('click', () => {
      const v = state.filteredVideos.find((x) => x.videoId === state.activeVideoId) || state.allVideos.find((x) => x.videoId === state.activeVideoId);
      if (v) toggleWatchLater(v);
    });
    $('playerAddToListBtn').addEventListener('click', () => {
      const v = state.filteredVideos.find((x) => x.videoId === state.activeVideoId) || state.allVideos.find((x) => x.videoId === state.activeVideoId);
      if (v) openAddToListModal(v);
    });
    $('miniPlayerToggleBtn').addEventListener('click', () => toggleMiniPlayer(true));
    $('expandFromMiniBtn').addEventListener('click', () => {
      toggleMiniPlayer(false);
      $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    $('closePlayerBtn').addEventListener('click', closePlayer);
    $('closeFromMiniBtn').addEventListener('click', closePlayer);
    $('openVideoYtBtn').addEventListener('click', () => {
      const v = state.filteredVideos.find((x) => x.videoId === state.activeVideoId);
      if (v) setVideoWatched(v, true, true);
    });
    $('theatreModeBtn').addEventListener('click', () => {
      state.miniPlayer = false;
      $('playerSection').classList.remove('mini-mode');
      state.theatreMode = !state.theatreMode;
      $('playerSection').classList.toggle('theatre', state.theatreMode);
    });
    $('toggleDescBtn').addEventListener('click', () => {
      const hidden = $('playerDescription').classList.toggle('hidden');
      $('toggleDescBtn').textContent = hidden ? 'Açıklamayı göster' : 'Açıklamayı gizle';
    });

    $('openAddModalBtn').addEventListener('click', () => { openModal('addChannelModal'); setTimeout(() => $('ytSearchInput').focus(), 50); });
    $('openImportQuickBtn').addEventListener('click', () => { openModal('settingsModal'); switchTab('tabSync'); });
    $('searchChannelForm').addEventListener('submit', (e) => { e.preventDefault(); searchChannelsToAdd($('ytSearchInput').value); });
    $('directAddBtn').addEventListener('click', () => {
      const q = $('ytSearchInput').value.trim();
      if (!q) return showToast('Kanal adı veya link yaz', 'error');
      addChannel({ query: q });
    });

    document.querySelectorAll('.tab-btn').forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));

    $('usernameSyncForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = $('syncChannelIdInput').value.trim();
      if (!username) return showToast('Kullanıcı adı yaz', 'error');
      const btn = $('syncSubsBtn'); const box = $('syncFeedbackBox');
      box.classList.add('hidden'); btn.disabled = true; btn.textContent = 'Çekiliyor...';
      try {
        const res = await apiFetch('/api/youtube/sync-subscriptions', { method: 'POST', body: JSON.stringify({ username, fetchVideos: true }) });
        await apiFetch('/api/recategorize', { method: 'POST', body: '{}' }).catch(() => {});
        const msg = `${res.totalFound} abonelik bulundu, ${res.added} yeni kanal eklendi.`;
        box.className = 'feedback-box success'; box.textContent = msg; box.classList.remove('hidden');
        showToast(msg, 'success');
        await loadAppState(false);
        await selectChannel('all', false);
      } catch (err) {
        box.className = 'feedback-box error'; box.textContent = (err.message || '').replace(/^PRIVATE_OR_EMPTY:/, ''); box.classList.remove('hidden');
      } finally { btn.disabled = false; btn.textContent = 'Abonelikleri Çek'; }
    });

    $('recategorizeBtn').addEventListener('click', async () => {
      const btn = $('recategorizeBtn'); btn.disabled = true; btn.textContent = 'İşleniyor...';
      try {
        const res = await apiFetch('/api/recategorize', { method: 'POST', body: JSON.stringify({ overwriteManual: false }) });
        showToast(`${res.updatedChannels} kanal ve ${res.updatedVideos} video güncellendi`, 'success');
        await loadAppState(false);
        if (state.selectedChannelId) await selectChannel(state.selectedChannelId, false);
      } catch (err) { showToast(err.message, 'error'); }
      finally { btn.disabled = false; btn.textContent = 'Yeniden Sınıflandır'; }
    });

    $('saveApiKeyBtn').addEventListener('click', async () => {
      const key = $('apiKeyInput').value.trim();
      if (!key) return showToast('API anahtarı gir', 'error');
      await apiFetch('/api/settings', { method: 'POST', body: JSON.stringify({ apiKey: key }) });
      $('apiKeyInput').value = '';
      showToast('API anahtarı kaydedildi', 'success');
      await loadAppState(false);
    });

    $('clearApiKeyBtn').addEventListener('click', async () => {
      await apiFetch('/api/settings', { method: 'POST', body: JSON.stringify({ apiKey: '' }) });
      showToast('Varsayılan API anahtarına sıfırlandı', 'info');
      await loadAppState(false);
    });
    $('exportBackupBtn').addEventListener('click', async () => {
      try {
        const data = await apiFetch('/api/backup/export');
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `yt-studyo-yedek-${getIstanbulDateKey(new Date())}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showToast('Yedek dosyası indirildi', 'success');
      } catch (err) { showToast(err.message, 'error'); }
    });
    $('importBackupBtn').addEventListener('click', () => $('backupImportInput').click());
    $('backupImportInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        const res = await apiFetch('/api/backup/import', { method: 'POST', body: JSON.stringify(parsed) });
        showToast(`Aktarıldı: ${res.channels} kanal, ${res.watchLater} Daha Sonra İzle`, 'success');
        await loadAppState(true);
        closeModal('settingsModal');
      } catch (err) { showToast(err.message || 'Yedek okunamadı', 'error'); }
      finally { e.target.value = ''; }
    });

    $('pickCsvBtn').addEventListener('click', () => $('csvFileInput').click());
    $('csvFileInput').addEventListener('change', (e) => { if (e.target.files[0]) importCsv(e.target.files[0]); });
    const dz = $('csvDropzone');
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('dragover'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) importCsv(e.dataTransfer.files[0]); });

    document.querySelectorAll('.modal-close').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
    document.querySelectorAll('.modal-overlay').forEach((o) => o.addEventListener('click', (e) => { if (e.target === o) o.classList.add('hidden'); }));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        const anyModal = Array.from(document.querySelectorAll('.modal-overlay')).some((m) => !m.classList.contains('hidden'));
        if (anyModal) document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.add('hidden'));
        else if (state.playerOpen && !state.miniPlayer) closePlayer();
        return;
      }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.key === '/') { e.preventDefault(); $('videoSearchInput').focus(); return; }
      if (!state.playerOpen) return;
      if (e.key === 'ArrowRight') $('nextVideoBtn').click();
      else if (e.key === 'ArrowLeft') $('prevVideoBtn').click();
      else if (e.key === 'w' || e.key === 'W') $('playerWatchedBtn').click();
      else if (e.key === 's' || e.key === 'S') $('playerWatchLaterBtn').click();
      else if (e.key === 'm' || e.key === 'M') toggleMiniPlayer();
      else if (e.key === 't' || e.key === 'T') $('theatreModeBtn').click();
    });

    $('mobileMenuBtn').addEventListener('click', openMobileSidebar);
    $('sidebarBackdrop').addEventListener('click', closeMobileSidebar);
  }

  async function importCsv(file) {
    try {
      const res = await apiFetch('/api/youtube/import-csv', { method: 'POST', body: JSON.stringify({ csv: await file.text() }) });
      await apiFetch('/api/recategorize', { method: 'POST', body: '{}' }).catch(() => {});
      showToast(`${res.added} yeni kanal eklendi`, 'success');
      await loadAppState(false);
      closeModal('settingsModal');
    } catch (err) { showToast(err.message, 'error'); }
  }

  applyTheme(state.theme);
  updateIstanbulClock();
  setInterval(updateIstanbulClock, 15000);
  bindEvents();
  loadAppState(true).catch((err) => showToast(err.message, 'error'));
})();
