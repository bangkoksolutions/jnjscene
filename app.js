const STORAGE_KEY = 'scenes';

const state = {
  scenes: [],
  editingId: null,
  customValues: [],
};

const els = {
  newSceneBtn: document.getElementById('newSceneBtn'),
  modal: document.getElementById('sceneModal'),
  closeModal: document.getElementById('closeModal'),
  cancelBtn: document.getElementById('cancelBtn'),
  modalTitle: document.getElementById('modalTitle'),
  form: document.getElementById('sceneForm'),
  sceneName: document.getElementById('sceneName'),
  scenesList: document.getElementById('scenesList'),
  emptyState: document.getElementById('emptyState'),
  customValueInput: document.getElementById('customValueInput'),
  addCustomValue: document.getElementById('addCustomValue'),
  customValuesList: document.getElementById('customValuesList'),
  testLetters: document.getElementById('testLetters'),
  testResults: document.getElementById('testResults'),
  clearTestBtn: document.getElementById('clearTestBtn'),
  sceneCategory: document.getElementById('sceneCategory'),
  testCategory: document.getElementById('testCategory'),
};

function loadScenes() {
  const raw = localStorage.getItem(STORAGE_KEY);
  state.scenes = raw ? JSON.parse(raw) : [];
  const map = { a: 'MOVE', b: 'KEEP', c: 'FIX', d: 'WH', e: 'STER' };
  let migrated = false;
  state.scenes.forEach(s => {
    if (Array.isArray(s.letters)) {
      const next = s.letters.map(l => map[l] || l);
      if (next.some((v, i) => v !== s.letters[i])) {
        s.letters = next;
        migrated = true;
      }
    }
  });
  if (migrated) saveScenes();
}

function saveScenes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.scenes));
}

function renderScenes() {
  els.scenesList.innerHTML = '';
  if (state.scenes.length === 0) {
    els.emptyState.style.display = 'block';
    return;
  }
  els.emptyState.style.display = 'none';

  state.scenes.forEach(scene => {
    const card = document.createElement('div');
    card.className = 'scene-card';
    card.innerHTML = `
      <div class="scene-card-info">
        <div class="scene-card-name">${escapeHtml(scene.name)}</div>
        <div class="scene-card-meta">
          ${scene.category ? `<span class="tag tag-category">${escapeHtml(scene.category)}</span>` : ''}
          ${scene.letters.map(l => `<span class="tag tag-letter">${escapeHtml(l)}</span>`).join('')}
        </div>
        <div class="scene-card-meta">
          ${scene.values.map(v => `<span class="tag tag-value">${escapeHtml(v)}</span>`).join('')}
        </div>
      </div>
      <div class="scene-card-actions">
        <button class="btn btn-sm btn-secondary" data-action="edit" data-id="${scene.id}">Edit</button>
        <button class="btn btn-sm btn-danger" data-action="delete" data-id="${scene.id}">Delete</button>
      </div>
    `;
    els.scenesList.appendChild(card);
  });
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function openModal(scene = null) {
  els.form.reset();
  state.customValues = [];
  state.editingId = scene ? scene.id : null;
  els.modalTitle.textContent = scene ? 'Edit Scene' : 'New Scene';

  if (scene) {
    els.sceneName.value = scene.name;
    els.sceneCategory.value = scene.category || '';
    document.querySelectorAll('input[name="letter"]').forEach(cb => {
      cb.checked = scene.letters.includes(cb.value);
    });
    const builtinValues = Array.from(document.querySelectorAll('input[name="value"]')).map(cb => cb.value);
    document.querySelectorAll('input[name="value"]').forEach(cb => {
      cb.checked = scene.values.includes(cb.value);
    });
    state.customValues = scene.values.filter(v => !builtinValues.includes(v));
  }
  renderCustomValues();
  els.modal.classList.remove('hidden');
}

function closeModal() {
  els.modal.classList.add('hidden');
  state.editingId = null;
  state.customValues = [];
}

function renderCustomValues() {
  els.customValuesList.innerHTML = '';
  state.customValues.forEach((v, i) => {
    const tag = document.createElement('span');
    tag.className = 'custom-value-tag';
    tag.innerHTML = `${escapeHtml(v)} <button type="button" data-idx="${i}">&times;</button>`;
    els.customValuesList.appendChild(tag);
  });
}

function handleSubmit(e) {
  e.preventDefault();
  const name = els.sceneName.value.trim();
  const category = els.sceneCategory.value;
  const letters = Array.from(document.querySelectorAll('input[name="letter"]:checked')).map(cb => cb.value);
  const builtinValues = Array.from(document.querySelectorAll('input[name="value"]:checked')).map(cb => cb.value);
  const values = [...builtinValues, ...state.customValues];

  if (!name) return;
  if (!category) {
    alert('Please select a category');
    return;
  }
  if (letters.length === 0) {
    alert('Please choose at least one option (MOVE, KEEP, FIX, WH, STER)');
    return;
  }
  if (values.length === 0) {
    alert('Please choose at least one value');
    return;
  }

  if (state.editingId) {
    const idx = state.scenes.findIndex(s => s.id === state.editingId);
    if (idx !== -1) {
      state.scenes[idx] = { ...state.scenes[idx], name, category, letters, values, updatedAt: Date.now() };
    }
  } else {
    state.scenes.push({
      id: crypto.randomUUID(),
      name,
      category,
      letters,
      values,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  saveScenes();
  renderScenes();
  renderTestResults();
  closeModal();
}

function handleListClick(e) {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;

  if (action === 'edit') {
    const scene = state.scenes.find(s => s.id === id);
    if (scene) openModal(scene);
  } else if (action === 'delete') {
    if (confirm('Delete this scene?')) {
      state.scenes = state.scenes.filter(s => s.id !== id);
      saveScenes();
      renderScenes();
      renderTestResults();
    }
  }
}

function handleAddCustomValue() {
  const v = els.customValueInput.value.trim();
  if (!v) return;
  if (state.customValues.includes(v)) {
    els.customValueInput.value = '';
    return;
  }
  state.customValues.push(v);
  els.customValueInput.value = '';
  renderCustomValues();
}

function renderTestResults() {
  const category = els.testCategory.value;
  const selected = Array.from(document.querySelectorAll('input[name="testLetter"]:checked')).map(cb => cb.value);

  if (!category && selected.length === 0) {
    els.testResults.innerHTML = '<div class="test-empty">Select category and options above to see matching scenes</div>';
    return;
  }
  if (!category) {
    els.testResults.innerHTML = '<div class="test-empty">Select a category to see matching scenes</div>';
    return;
  }
  if (selected.length === 0) {
    els.testResults.innerHTML = '<div class="test-empty">Select options to see matching scenes</div>';
    return;
  }

  const matches = state.scenes.filter(scene =>
    scene.category === category &&
    scene.letters.length === selected.length &&
    selected.every(l => scene.letters.includes(l))
  );

  const categoryTag = `<span class="tag tag-category">${escapeHtml(category)}</span>`;
  const selectedTags = selected.map(l => `<span class="tag tag-letter">${escapeHtml(l)}</span>`).join(' ');
  let html = `<div class="test-results-summary">Selected: ${categoryTag} ${selectedTags} &nbsp;&middot;&nbsp; ${matches.length} scene(s) matched</div>`;

  if (matches.length === 0) {
    html += '<div class="test-empty">No scenes match the selected category and options</div>';
  } else {
    html += matches.map(scene => `
      <div class="result-card">
        <div class="result-card-name">${escapeHtml(scene.name)}</div>
        <div class="result-card-meta">
          ${scene.category ? `<span class="tag tag-category">${escapeHtml(scene.category)}</span>` : ''}
          ${scene.letters.map(l => `<span class="tag tag-letter">${escapeHtml(l)}</span>`).join('')}
        </div>
        <div class="result-card-meta">
          ${scene.values.map(v => `<span class="tag tag-value">${escapeHtml(v)}</span>`).join('')}
        </div>
      </div>
    `).join('');
  }

  els.testResults.innerHTML = html;
}

els.testLetters.addEventListener('change', renderTestResults);
els.testCategory.addEventListener('change', renderTestResults);
els.clearTestBtn.addEventListener('click', () => {
  document.querySelectorAll('input[name="testLetter"]').forEach(cb => cb.checked = false);
  els.testCategory.value = '';
  renderTestResults();
});

els.newSceneBtn.addEventListener('click', () => openModal());
els.closeModal.addEventListener('click', closeModal);
els.cancelBtn.addEventListener('click', closeModal);
els.modal.addEventListener('click', e => { if (e.target === els.modal) closeModal(); });
els.form.addEventListener('submit', handleSubmit);
els.scenesList.addEventListener('click', handleListClick);
els.addCustomValue.addEventListener('click', handleAddCustomValue);
els.customValueInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    e.preventDefault();
    handleAddCustomValue();
  }
});
els.customValuesList.addEventListener('click', e => {
  const btn = e.target.closest('button[data-idx]');
  if (!btn) return;
  state.customValues.splice(Number(btn.dataset.idx), 1);
  renderCustomValues();
});

loadScenes();
renderScenes();
renderTestResults();
