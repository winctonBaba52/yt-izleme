(() => {
  'use strict';

  const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  const MONTHS_SHORT_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];

  const state = {
    today: getLocalDateKey(new Date()),
    settings: { hasApiKey: false, apiKeyMasked: '', myChannelId: '', watchLaterPlaylistId: '', watchLaterPlaylistTitle: '' },
    categories: [],
    channels: [],
    watchLaterIds: new Set(),
    watchLaterCount: 0,
    watchedIds: new Set(),
    selectedChannelId: null, // 'all' | 'favorites' | 'watch_later' | UC...
    selectedChannelCategory: 'Tümü',
    videoTypeFilter: 'all', // 'all' | 'normal' | 'shorts'
    selectedVideoCategory: 'Tümü',
    unwatchedOnly: false,
    allVideos: [],
    filteredVideos: [],
    activeVideoId: null,
    filterMode: 'today',
    selectedDate: '',
    searchQuery: '',
    sortBy: 'newest',
    sidebarQuery: '',
    theatreMode: false,
    editingCategoryChannelId: null
  };

  const $ = (id) => document.getElementById(id);

  function getLocalDateKey(dt) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function shiftDateKey(baseKey, delta) {
    const [y, m, d] = baseKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + delta);
    return getLocalDateKey(dt);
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
    return `${dt.getDate()} ${MONTHS_TR[dt.getMonth()]} ${dt.getFullYear()} · ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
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
    }, 2700);
  }

  async function apiFetch(url, options = {}) {
    return window.LocalBackend.request(url, options);
  }

  // Load state
  async function loadAppState(autoSelect = false) {
    const data = await apiFetch('/api/state');
    state.today = data.today || getLocalDateKey(new Date());
    state.settings = data.settings || state.settings;
    state.categories = data.categories || [];
    state.channels = data.channels || [];
    state.watchLaterIds = new Set(data.watchLaterIds || []);
    state.watchLaterCount = Number(data.watchLaterCount) || state.watchLaterIds.size;
    state.watchedIds = new Set(data.watchedIds || []);

    const dot = $('engineDot');
    dot.classList.toggle('api', !!state.settings.hasApiKey);
    $('engineText').textContent = state.settings.hasApiKey ? 'YouTube API v3' : 'Canlı YouTube';
    updateAutoSyncLabel();

    $('apiKeyStatusText').textContent = state.settings.hasApiKey
      ? `Aktif anahtar: ${state.settings.apiKeyMasked}`
      : 'Kayıtlı API anahtarı yok';

    if (state.settings.myChannelId && !$('syncChannelIdInput').value) {
      $('syncChannelIdInput').value = state.settings.myChannelId;
    }

    renderSidebar();
    updateHeader();
    renderWatchLaterSyncPanel();
    renderWatchLaterSettings();

    if (autoSelect) {
      const savedView = sessionStorage.getItem('yt_takip_view');
      const validView = savedView === 'watch_later' || savedView === 'favorites' || savedView === 'all' ||
        state.channels.some((c) => c.channelId === savedView);
      if (validView) {
        await selectChannel(savedView, savedView === 'watch_later');
      } else if (state.channels.length > 0) {
        await selectChannel('all', false);
      } else {
        renderNoChannels();
      }
      // Always force-check YouTube on page reload so newly added mobile videos appear immediately!
      triggerAutoSync(true, true);
    }
  }

  function updateAutoSyncLabel(isSyncing = false) {
    const dot = $('autoSyncDot');
    const lbl = $('autoSyncLabel');
    if (!dot || !lbl) return;
    dot.classList.toggle('syncing', isSyncing);
    if (isSyncing) {
      lbl.textContent = 'Kontrol ediliyor...';
      return;
    }
    const handle = state.settings.myChannelId;
    const hasWl = !!state.settings.watchLaterPlaylistId;
    if (handle && hasWl) lbl.textContent = `Oto senkron · ${handle} + Liste`;
    else if (handle) lbl.textContent = `Oto senkron · ${handle}`;
    else if (hasWl) lbl.textContent = 'Oto senkron · Liste aktif';
    else lbl.textContent = 'Oto senkron pasif';
  }

  async function triggerAutoSync(force = false, silent = false) {
    if (!state.settings.myChannelId && !state.settings.watchLaterPlaylistId && !force) return;
    updateAutoSyncLabel(true);
    try {
      const res = await apiFetch('/api/youtube/auto-sync', { method: 'POST', body: JSON.stringify({ force }) });
      const newSubs = Number(res.addedCount) || 0;
      const newWl = Number(res.watchLaterAddedCount) || 0;

      if (newSubs > 0) {
        const names = (res.added || []).map((c) => c.title).slice(0, 3).join(', ');
        showToast(`Yeni abonelik eklendi: ${names}${newSubs > 3 ? ` (+${newSubs - 3})` : ''}`, 'success');
      }
      if (newWl > 0) {
        const titles = (res.watchLaterAdded || []).map((v) => v.title).slice(0, 2).join(', ');
        showToast(`Daha Sonra İzle'ye ${newWl} yeni video düştü: ${titles}${newWl > 2 ? ` (+${newWl - 2})` : ''}`, 'success');
      }

      if (newSubs > 0 || newWl > 0) {
        await loadAppState(false);
        if (newSubs > 0 && state.selectedChannelId === 'all') await selectChannel('all', false);
        else if (newWl > 0 && state.selectedChannelId === 'watch_later') await selectChannel('watch_later', false);
      } else if (!silent) {
        const msg = state.settings.watchLaterPlaylistId
          ? 'Abonelikler ve Daha Sonra İzle güncel'
          : 'Aboneliklerin güncel — yeni kanal yok';
        showToast(msg, 'info');
      }
    } catch (err) {
      if (!silent) showToast(err.message || 'Kontrol edilemedi', 'error');
    } finally {
      updateAutoSyncLabel(false);
    }
  }

  // Mark video as watched or unwatched — live decrements channel badge by 1!
  async function setVideoWatched(video, targetWatched = null, silent = false) {
    if (!video || !video.videoId) return;
    const vid = video.videoId;
    const wasWatched = state.watchedIds.has(vid);
    const nextWatched = targetWatched === null ? !wasWatched : !!targetWatched;
    if (nextWatched === wasWatched) return;

    // Optimistic instant UI update (channel badge drops by 1 immediately!)
    if (nextWatched) state.watchedIds.add(vid);
    else state.watchedIds.delete(vid);

    if (video.dateKey === state.today && video.channelId) {
      const ch = state.channels.find((c) => c.channelId === video.channelId);
      if (ch) {
        ch.todayCount = Math.max(0, (Number(ch.todayCount) || 0) + (nextWatched ? -1 : 1));
      }
    }

    renderSidebar();
    updatePlayerWatchedBtn(vid);
    updateMarkAllBtn();
    updateUnwatchedCountBadge();

    if (state.unwatchedOnly && nextWatched) {
      applyFiltersAndRender(false);
    } else {
      syncWatchedDom(vid, nextWatched);
    }

    try {
      await apiFetch('/api/watched/toggle', {
        method: 'POST',
        body: JSON.stringify({ videoId: vid, watched: nextWatched })
      });
      // Background sync exact counts from server
      apiFetch('/api/state').then((st) => {
        state.channels = st.channels || state.channels;
        state.watchedIds = new Set(st.watchedIds || []);
        renderSidebar();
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
    applyFiltersAndRender(false);
    showToast(`${vids.length} video izlendi olarak işaretlendi ✓`, 'success');

    try {
      await apiFetch('/api/watched/mark-many', { method: 'POST', body: JSON.stringify({ videoIds: vids }) });
      const st = await apiFetch('/api/state');
      state.channels = st.channels || state.channels;
      state.watchedIds = new Set(st.watchedIds || []);
      renderSidebar();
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
        `<button class="cat-pill ${state.selectedChannelCategory === cat ? 'active' : ''}" data-ch-cat="${escapeHtml(cat)}">${escapeHtml(cat)} <span style="opacity:.6">${cnt}</span></button>`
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

    $('favSectionWrap').classList.toggle('hidden', visibleFavs.length === 0);
    $('favCountLabel').textContent = visibleFavs.length;
    $('favChannelList').innerHTML = visibleFavs.map(buildChannelRow).join('');

    $('channelsHeadingText').textContent = cat === 'Tümü' ? 'Abonelikler' : cat;
    $('channelCountLabel').textContent = filtered.length;
    $('channelList').innerHTML = filtered.length > 0
      ? filtered.map(buildChannelRow).join('')
      : `<div style="padding:16px 8px;color:var(--text-3);font-size:12px;text-align:center;">Kanal bulunamadı</div>`;
  }

  function renderNoChannels() {
    $('activeChannelTitle').textContent = 'YT Takip';
    $('activeChannelMeta').textContent = 'Başlamak için + simgesiyle kanal ekle';
    $('activeChannelAvatar').textContent = 'YT';
    $('headerCategoryBtn').classList.add('hidden');
    $('toggleHeaderFavBtn').classList.add('hidden');
    $('openChannelYtLink').classList.add('hidden');
    $('markAllWatchedBtn').classList.add('hidden');
    $('playerSection').classList.add('hidden');
    $('videosSection').classList.add('hidden');
    $('activeDatesBar').classList.add('hidden');
    if (!state.settings.hasApiKey) {
      $('emptyStateTitle').textContent = 'Başlamak için YouTube API Anahtarı Gir';
      $('emptyStateDesc').textContent = 'Bu web sürümü sunucusuz çalışır. Ayarlar → YouTube API v3 sekmesinden anahtarını gir veya mevcut yedek (JSON) dosyanı içe aktar.';
      $('emptyAddChannelBtn').textContent = '⚙ Ayarları Aç';
    } else {
      $('emptyStateTitle').textContent = 'Henüz kanal eklenmedi';
      $('emptyStateDesc').textContent = 'YouTube kanallarını ekleyerek günlük videolarını burada takip edebilirsin.';
      $('emptyAddChannelBtn').textContent = '+ Kanal Ekle';
    }
    $('emptyStateQuickDates').innerHTML = '';
    $('showAllVideosBtn').classList.add('hidden');
    $('showWeekVideosBtn').classList.add('hidden');
    $('emptyAddChannelBtn').classList.remove('hidden');
    $('emptyState').classList.remove('hidden');
  }

  async function selectChannel(channelId, forceRefresh = false) {
    const prev = state.selectedChannelId;
    state.selectedChannelId = channelId;
    try { sessionStorage.setItem('yt_takip_view', channelId); } catch (_) {}
    state.activeVideoId = null;
    state.videoTypeFilter = 'all';
    state.selectedVideoCategory = 'Tümü';

    if (channelId === 'watch_later') state.filterMode = 'all';
    else if (prev === 'watch_later' && state.filterMode === 'all') state.filterMode = 'today';

    closeMobileSidebar();
    renderSidebar();
    updateHeader();
    renderWatchLaterSyncPanel();

    $('loadingState').classList.remove('hidden');
    $('emptyState').classList.add('hidden');
    $('playerSection').classList.add('hidden');
    $('videosSection').classList.add('hidden');

    try {
      const data = channelId === 'watch_later'
        ? await apiFetch(`/api/watch-later${forceRefresh ? '?refresh=1' : ''}`)
        : await apiFetch(`/api/channels/${encodeURIComponent(channelId)}/videos${forceRefresh ? '?refresh=1' : ''}`);
      state.allVideos = data.videos || [];

      apiFetch('/api/state').then((st) => {
        state.settings = st.settings || state.settings;
        state.channels = st.channels || state.channels;
        state.watchLaterIds = new Set(st.watchLaterIds || []);
        state.watchLaterCount = Number(st.watchLaterCount) || state.watchLaterIds.size;
        state.watchedIds = new Set(st.watchedIds || []);
        renderSidebar();
        updateHeader();
        renderWatchLaterSyncPanel();
        renderWatchLaterSettings();
      }).catch(() => {});

      applyFiltersAndRender(true);

      // When opening Daha Sonra İzle, also check linked YouTube playlist live in the background!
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
                applyFiltersAndRender(true);
              }
            }
          })
          .catch(() => {});
      }
    } catch (err) {
      showToast(err.message || 'Videolar alınamadı', 'error');
      state.allVideos = [];
      applyFiltersAndRender(true);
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
      av.textContent = 'ALL';
      title.textContent = state.selectedChannelCategory === 'Tümü' ? 'Tüm Akış' : state.selectedChannelCategory;
      meta.textContent = `${state.channels.length} kanal · ${getFilterLabel()}`;
      catBtn.classList.add('hidden'); favBtn.classList.add('hidden'); ytLink.classList.add('hidden');
      return;
    }

    if (state.selectedChannelId === 'favorites') {
      av.textContent = '★';
      title.textContent = 'Favoriler';
      meta.textContent = `${state.channels.filter((c) => c.favorite).length} favori kanal · ${getFilterLabel()}`;
      catBtn.classList.add('hidden'); favBtn.classList.add('hidden'); ytLink.classList.add('hidden');
      return;
    }

    if (state.selectedChannelId === 'watch_later') {
      av.textContent = '🕒';
      title.textContent = 'Daha Sonra İzle';
      const wlTitle = state.settings.watchLaterPlaylistTitle || (state.settings.watchLaterPlaylistId ? 'Bağlı Liste' : '');
      meta.textContent = wlTitle
        ? `${state.watchLaterCount} kayıtlı video · Oto senkron: ${wlTitle}`
        : `${state.watchLaterCount} kayıtlı video`;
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
    if (unwatchedCount > 0) btn.textContent = `✓ Tümünü izlendi say (${unwatchedCount})`;
  }

  function getFilterLabel() {
    switch (state.filterMode) {
      case 'today': return `Bugün (${formatShortDayMonth(state.today)})`;
      case 'yesterday': return `Dün (${formatShortDayMonth(shiftDateKey(state.today, -1))})`;
      case 'week': return 'Son 7 Gün';
      case 'month': return 'Son 30 Gün';
      case 'all': return 'Tümü';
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
    if (dateVideos.length === 0) {
      if (seg) seg.classList.add('hidden');
      wrap.innerHTML = '';
      return;
    }

    let shortCount = 0;
    let normalCount = 0;
    dateVideos.forEach((v) => {
      if (v.isShort) shortCount++;
      else normalCount++;
    });

    if (seg) {
      seg.classList.remove('hidden');
      $('vtypeAllCount').textContent = dateVideos.length;
      $('vtypeNormalCount').textContent = normalCount;
      $('vtypeShortsCount').textContent = shortCount;
      seg.querySelectorAll('[data-vtype]').forEach((b) => {
        b.classList.toggle('active', b.dataset.vtype === state.videoTypeFilter);
      });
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
    sorted.slice(0, 7).forEach(([cat, cnt]) => {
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
    const dates = Array.from(counts.keys()).sort().reverse().slice(0, 12);
    if (dates.length === 0) { bar.classList.add('hidden'); return; }
    bar.classList.remove('hidden');
    list.innerHTML = dates.map((dk) => {
      const active = (state.filterMode === 'date' && state.selectedDate === dk) || (state.filterMode === 'today' && dk === state.today);
      return `<button class="date-link-pill ${active ? 'active' : ''}" data-pick-date="${escapeHtml(dk)}">${escapeHtml(dk === state.today ? 'Bugün' : formatShortDayMonth(dk))}</button>`;
    }).join('');
  }

  function applyFiltersAndRender(autoSelectTop = false) {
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

    let list = state.unwatchedOnly
      ? baseList.filter((v) => !state.watchedIds.has(v.videoId))
      : baseList.slice();

    const isWatchLater = state.selectedChannelId === 'watch_later';
    if (state.sortBy === 'oldest') {
      list.sort((a, b) => (isWatchLater ? (a.savedAt || a.publishedAt || '') : (a.publishedAt || '')).localeCompare(isWatchLater ? (b.savedAt || b.publishedAt || '') : (b.publishedAt || '')));
    } else if (state.sortBy === 'views') {
      list.sort((a, b) => (Number(b.views) || 0) - (Number(a.views) || 0));
    } else {
      list.sort((a, b) => (isWatchLater ? (b.savedAt || b.publishedAt || '') : (b.publishedAt || '')).localeCompare(isWatchLater ? (a.savedAt || a.publishedAt || '') : (a.publishedAt || '')));
    }

    state.filteredVideos = list;
    updateMarkAllBtn();

    if (list.length === 0) {
      $('playerSection').classList.add('hidden');
      $('ytPlayerFrame').src = '';
      $('videosSection').classList.add('hidden');
      renderEmptyState();
      return;
    }

    $('emptyState').classList.add('hidden');
    $('playerSection').classList.remove('hidden');
    $('videosSection').classList.remove('hidden');

    if (autoSelectTop || !list.some((v) => v.videoId === state.activeVideoId)) {
      loadVideoInPlayer(list[0], false);
    }

    renderUpNextList();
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
        ? 'Telefonda bağlı oynatma listene video eklediğinde otomatik buraya düşer. İstersen buradaki videolardaki 🕒 simgesini de kullanabilirsin.'
        : 'Yukarıdan YouTube oynatma listeni bağlayarak telefondan eklediklerini otomatik çekebilir veya videolardaki 🕒 simgesine basarak kaydedebilirsin.';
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

  function loadVideoInPlayer(video, autoplay = false) {
    if (!video) return;
    state.activeVideoId = video.videoId;

    // When user actively clicks/plays a video, mark it watched & decrement channel counter by 1!
    if (autoplay) {
      setVideoWatched(video, true, true);
    }

    const origin = encodeURIComponent(window.location.origin);
    const embedUrl = `https://www.youtube.com/embed/${encodeURIComponent(video.videoId)}?rel=0&origin=${origin}${autoplay ? '&autoplay=1' : ''}`;
    const frame = $('ytPlayerFrame');
    if (frame.src !== embedUrl) frame.src = embedUrl;

    $('playerTitle').textContent = video.title || 'Video';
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
      const meta = [v.channelTitle, formatShortDayMonth(v.dateKey)].filter(Boolean).join(' · ');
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
    const parts = [state.selectedChannelId === 'watch_later' ? 'Kaydedilen Videolar' : getFilterLabel(), typeLabel, catLabel].filter(Boolean);
    $('videosSectionTitle').textContent = parts.join(' · ');
    $('videosCountBadge').textContent = `${videos.length} video`;

    $('videoGrid').innerHTML = videos.map((v) => {
      const isPlaying = v.videoId === state.activeVideoId;
      const isSaved = state.watchLaterIds.has(v.videoId);
      const isWatched = state.watchedIds.has(v.videoId);
      const chObj = state.channels.find((c) => c.channelId === v.channelId);
      const avUrl = v.channelAvatar || (chObj ? chObj.avatar : '');
      const subMeta = [formatShortDayMonth(v.dateKey), formatViews(v.views)].filter(Boolean).join(' · ');

      return `
        <article class="video-card ${isPlaying ? 'playing' : ''} ${isWatched ? 'watched' : ''}" data-video-id="${escapeHtml(v.videoId)}">
          <div class="thumb-box">
            <img src="${escapeHtml(v.thumbnail || `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg`)}" alt="" loading="lazy" />
            <span class="watched-pill ${isWatched ? '' : 'hidden'}">✓ İzlendi</span>
            ${v.isShort ? '<span class="short-tag">⚡ Short</span>' : ''}
            ${v.duration ? `<span class="dur-pill">${escapeHtml(v.duration)}</span>` : ''}
            <div class="thumb-hover-play">
              <div class="play-bubble">
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.14v14l11-7-11-7z" /></svg>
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
                <button type="button" class="card-act-btn ${isSaved ? 'saved' : ''}" data-wl-id="${escapeHtml(v.videoId)}" title="${isSaved ? 'Listeden çıkar' : 'Daha Sonra İzle'}">${isSaved ? '✓' : '🕒'}</button>
                <a class="card-act-btn" data-ext-watch-id="${escapeHtml(v.videoId)}" href="${escapeHtml(v.url || `https://www.youtube.com/watch?v=${v.videoId}`)}" target="_blank" rel="noopener noreferrer" title="YouTube'da Aç">↗</a>
              </div>
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  // Channel Actions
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
      if (state.activeVideoId === video.videoId) updatePlayerWatchLaterBtn(video.videoId);

      if (state.selectedChannelId === 'watch_later' && !res.saved) {
        state.allVideos = state.allVideos.filter((v) => v.videoId !== video.videoId);
        applyFiltersAndRender(state.activeVideoId === video.videoId);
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

  // Watch Later YouTube Playlist Auto-Sync UI & Actions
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
          ? `"${res.playlistTitle}" senkronlandı: ${res.addedCount} yeni video eklendi (toplam ${res.totalRemote} video).`
          : `"${res.playlistTitle}" güncel (${res.totalRemote} video kontrol edildi).`;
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
          `${state.settings.myChannelId || 'Kanalında'} herkese açık oynatma listesi bulunamadı. Telefonda yeni bir liste oluşturup gizliliğini 'Liste Dışı' yaparsan linkini direkt yukarı yapıştırabilirsin (kimse göremez ama buraya otomatik düşer).`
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

  function openModal(id) { $(id).classList.remove('hidden'); }
  function closeModal(id) { $(id).classList.add('hidden'); }
  function openMobileSidebar() { $('sidebar').classList.add('open'); $('sidebarBackdrop').classList.remove('hidden'); }
  function closeMobileSidebar() { $('sidebar').classList.remove('open'); $('sidebarBackdrop').classList.add('hidden'); }
  function switchTab(tabId) {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === tabId));
    document.querySelectorAll('.tab-panel').forEach((p) => { p.classList.toggle('hidden', p.id !== tabId); p.classList.toggle('active', p.id === tabId); });
  }

  // Events
  function bindEvents() {
    $('channelSearchInput').addEventListener('input', (e) => { state.sidebarQuery = e.target.value; renderSidebar(); });
    $('channelCategoryPills').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-ch-cat]');
      if (!pill) return;
      state.selectedChannelCategory = pill.dataset.chCat;
      renderSidebar();
      if (state.selectedChannelId === 'all') applyFiltersAndRender(true);
    });

    $('allChannelsItem').addEventListener('click', () => selectChannel('all', false));
    $('favFeedItem').addEventListener('click', () => selectChannel('favorites', false));
    $('watchLaterItem').addEventListener('click', () => selectChannel('watch_later', false));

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
      if (state.selectedChannelId && !['all', 'favorites', 'watch_later'].includes(state.selectedChannelId)) toggleFavorite(state.selectedChannelId);
    });
    $('headerCategoryBtn').addEventListener('click', () => {
      if (state.selectedChannelId && !['all', 'favorites', 'watch_later'].includes(state.selectedChannelId)) openCategoryModal(state.selectedChannelId);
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

    document.querySelectorAll('.seg-btn[data-preset]').forEach((b) => b.addEventListener('click', () => { state.filterMode = b.dataset.preset; applyFiltersAndRender(true); }));
    $('videoTypeSegment').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-vtype]');
      if (!btn) return;
      state.videoTypeFilter = btn.dataset.vtype;
      applyFiltersAndRender(true);
    });
    $('singleDateInput').addEventListener('change', (e) => {
      if (e.target.value) { state.filterMode = 'date'; state.selectedDate = e.target.value; }
      else { state.filterMode = 'today'; state.selectedDate = ''; }
      applyFiltersAndRender(true);
    });
    document.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-pick-date]');
      if (!pick) return;
      state.filterMode = 'date'; state.selectedDate = pick.dataset.pickDate;
      $('singleDateInput').value = state.selectedDate;
      applyFiltersAndRender(true);
    });

    $('videoCategoryPills').addEventListener('click', (e) => {
      const pill = e.target.closest('[data-vcat]');
      if (!pill) return;
      state.selectedVideoCategory = pill.dataset.vcat;
      applyFiltersAndRender(true);
    });

    $('unwatchedOnlyBtn').addEventListener('click', () => {
      state.unwatchedOnly = !state.unwatchedOnly;
      applyFiltersAndRender(true);
    });

    $('videoSearchInput').addEventListener('input', (e) => { state.searchQuery = e.target.value; applyFiltersAndRender(false); });
    $('sortSelect').addEventListener('change', (e) => { state.sortBy = e.target.value; applyFiltersAndRender(false); });

    $('showAllVideosBtn').addEventListener('click', () => { state.filterMode = 'all'; applyFiltersAndRender(true); });
    $('showWeekVideosBtn').addEventListener('click', () => { state.filterMode = 'week'; applyFiltersAndRender(true); });
    $('emptyAddChannelBtn').addEventListener('click', () => {
      if (!state.settings.hasApiKey) {
        openModal('settingsModal');
        switchTab('tabApi');
      } else {
        openModal('addChannelModal');
        $('ytSearchInput').focus();
      }
    });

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

    // Up-Next side playlist click -> play & mark watched!
    $('upNextList').addEventListener('click', (e) => {
      const item = e.target.closest('.upnext-item');
      if (!item) return;
      const v = state.filteredVideos.find((x) => x.videoId === item.dataset.videoId);
      if (v) loadVideoInPlayer(v, true);
    });

    $('manualSyncNowBtn').addEventListener('click', () => triggerAutoSync(true, false));
    setInterval(() => {
      if (!document.hidden && (state.settings.myChannelId || state.settings.watchLaterPlaylistId)) {
        triggerAutoSync(false, true);
      }
    }, 30000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && (state.settings.myChannelId || state.settings.watchLaterPlaylistId)) {
        triggerAutoSync(true, true);
      }
    });

    // Watch Later Sync Panel & Settings Events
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

    // Video grid interactions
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
        $('playerSection').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    // Player controls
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
    $('openVideoYtBtn').addEventListener('click', () => {
      const v = state.filteredVideos.find((x) => x.videoId === state.activeVideoId);
      if (v) setVideoWatched(v, true, true);
    });
    $('theatreModeBtn').addEventListener('click', () => {
      state.theatreMode = !state.theatreMode;
      $('playerSection').classList.toggle('theatre', state.theatreMode);
    });
    $('toggleDescBtn').addEventListener('click', () => {
      const hidden = $('playerDescription').classList.toggle('hidden');
      $('toggleDescBtn').textContent = hidden ? 'Açıklamayı göster' : 'Açıklamayı gizle';
    });

    // Modals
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
        const res = await apiFetch('/api/youtube/sync-subscriptions', { method: 'POST', body: JSON.stringify({ username }) });
        await apiFetch('/api/recategorize', { method: 'POST', body: '{}' }).catch(() => {});
        const msg = `${res.totalFound} abonelik bulundu, ${res.added} yeni kanal eklendi.`;
        box.className = 'feedback-box success'; box.textContent = msg; box.classList.remove('hidden');
        showToast(msg, 'success');
        await loadAppState(false);
      } catch (err) {
        box.className = 'feedback-box error'; box.textContent = (err.message || '').replace(/^PRIVATE_OR_EMPTY:/, ''); box.classList.remove('hidden');
      } finally { btn.disabled = false; btn.textContent = 'Abonelikleri Çek'; }
    });

    $('recategorizeBtn').addEventListener('click', async () => {
      const btn = $('recategorizeBtn'); btn.disabled = true; btn.textContent = 'İşleniyor...';
      try {
        const res = await apiFetch('/api/recategorize', { method: 'POST', body: JSON.stringify({ overwriteManual: false }) });
        showToast(`${res.updatedChannels} kanal ve ${res.updatedVideos} video kategorilendirildi`, 'success');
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
      showToast('API anahtarı temizlendi', 'info');
      await loadAppState(false);
    });

    $('exportBackupBtn').addEventListener('click', async () => {
      try {
        const data = await apiFetch('/api/backup/export');
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `yt-takip-yedek-${getLocalDateKey(new Date())}.json`;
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
      if (e.key === 'Escape') { document.querySelectorAll('.modal-overlay').forEach((m) => m.classList.add('hidden')); return; }
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      if (e.key === 'ArrowRight') $('nextVideoBtn').click();
      else if (e.key === 'ArrowLeft') $('prevVideoBtn').click();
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

  bindEvents();
  loadAppState(true).catch((err) => showToast(err.message, 'error'));
})();
