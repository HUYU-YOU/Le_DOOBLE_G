// save.js — Couche de sauvegarde résiliente pour Slime Tactics (v5 + backup + window.name)
(function (global) {
  'use strict';

  const PRIMARY_KEY = 'slime_tactics_v5_save';
  const BACKUP_KEY  = PRIMARY_KEY + '_backup';
  const LEGACY_KEYS = ['slime_tactics_v4_save', 'slime_tactics_v3_save', 'slimeClickerSave'];
  const NAME_PREFIX = 'SLIME_TACTICS_SAVE_V5:';

  function storageAvailable() {
    try {
      const t = '__st_test__';
      global.localStorage.setItem(t, '1');
      global.localStorage.removeItem(t);
      return true;
    } catch (_) {
      return false;
    }
  }

  const HAS_STORAGE = storageAvailable();

  function looksValidState(obj) {
    if (!obj || typeof obj !== 'object') return false;
    if (Array.isArray(obj.collection) && obj.collection.length > 0) return true;
    if (obj.currencies && typeof obj.currencies === 'object') return true;
    return false;
  }

  function safeParse(raw) {
    if (!raw || typeof raw !== 'string') return null;
    try {
      const parsed = JSON.parse(raw);
      return looksValidState(parsed) ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function readWindowNameBackup() {
    try {
      const n = global.name || '';
      const idx = n.indexOf(NAME_PREFIX);
      if (idx === -1) return null;
      const jsonPart = n.slice(idx + NAME_PREFIX.length);
      return safeParse(jsonPart);
    } catch (_) {
      return null;
    }
  }

  function writeWindowNameBackup(jsonStr) {
    try {
      if (jsonStr.length > 1800000) return; // évite de saturer window.name
      const current = global.name || '';
      const idx = current.indexOf(NAME_PREFIX);
      const base = idx === -1 ? current : current.slice(0, idx);
      global.name = base + NAME_PREFIX + jsonStr;
    } catch (_) {}
  }

  const SlimeSave = {
    primaryKey: PRIMARY_KEY,
    backupKey: BACKUP_KEY,

    save(stateObj) {
      if (!stateObj || typeof stateObj !== 'object') return false;
      let serialized = '';
      try {
        serialized = JSON.stringify(stateObj);
      } catch (e) {
        console.warn('[save.js] Sérialisation impossible:', e);
        return false;
      }

      let ok = false;
      if (HAS_STORAGE) {
        try {
          global.localStorage.setItem(PRIMARY_KEY, serialized);
          global.localStorage.setItem(BACKUP_KEY, serialized);
          ok = true;
        } catch (e) {
          console.warn('[save.js] localStorage refusé/plein:', e);
        }
      }

      writeWindowNameBackup(serialized);
      this.updateIndicator(ok ? '✓ Sauvegardé' : '⚠ Mémoire session');
      return true;
    },

    load() {
      const candidates = [];

      if (HAS_STORAGE) {
        for (const k of [PRIMARY_KEY, BACKUP_KEY, ...LEGACY_KEYS]) {
          try {
            const raw = global.localStorage.getItem(k);
            const parsed = safeParse(raw);
            if (parsed) candidates.push({ key: k, data: parsed });
          } catch (_) {}
        }
      }

      const winData = readWindowNameBackup();
      if (winData) candidates.push({ key: 'window.name', data: winData });

      if (candidates.length === 0) return null;

      // Choisit la sauvegarde avec le plus de collection / progression
      candidates.sort((a, b) => {
        const lenA = Array.isArray(a.data.collection) ? a.data.collection.length : 0;
        const lenB = Array.isArray(b.data.collection) ? b.data.collection.length : 0;
        if (lenB !== lenA) return lenB - lenA;
        const stA = Number(a.data.stats?.totalSummons || 0);
        const stB = Number(b.data.stats?.totalSummons || 0);
        return stB - stA;
      });

      const best = candidates[0].data;
      // Répare automatiquement les clés manquantes si besoin
      if (HAS_STORAGE) {
        try {
          const json = JSON.stringify(best);
          if (!global.localStorage.getItem(PRIMARY_KEY)) {
            global.localStorage.setItem(PRIMARY_KEY, json);
          }
          if (!global.localStorage.getItem(BACKUP_KEY)) {
            global.localStorage.setItem(BACKUP_KEY, json);
          }
        } catch (_) {}
      }
      return best;
    },

    exportJson(stateObj) {
      const data = stateObj || global.state || this.load();
      if (!data) return '';
      return JSON.stringify(data, null, 2);
    },

    importJson(jsonText) {
      const parsed = safeParse(jsonText);
      if (!parsed) return false;
      this.save(parsed);
      return parsed;
    },

    clearAll() {
      if (HAS_STORAGE) {
        for (const k of [PRIMARY_KEY, BACKUP_KEY, ...LEGACY_KEYS]) {
          try { global.localStorage.removeItem(k); } catch (_) {}
        }
      }
      try {
        const current = global.name || '';
        const idx = current.indexOf(NAME_PREFIX);
        if (idx !== -1) global.name = current.slice(0, idx);
      } catch (_) {}
    },

    updateIndicator(text) {
      const el = document.getElementById('save-indicator');
      if (el) {
        el.textContent = text;
        el.style.opacity = '1';
      }
    }
  };

  global.SlimeSave = SlimeSave;

  // Sauvegarde d'urgence avant fermeture / F5 si global.state existe
  global.addEventListener('beforeunload', () => {
    if (global.state && typeof global.state === 'object') {
      SlimeSave.save(global.state);
    }
  });
})(window);
