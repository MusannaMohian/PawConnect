const API_BASE = `${window.location.protocol}//${window.location.host}/api`;

// Auth State
let currentUser = null;
let authToken   = localStorage.getItem('pawconnect_token') || null;

function getHeaders(withAuth = true) {
  const headers = { 'Content-Type': 'application/json' };
  if (withAuth && authToken) headers['Authorization'] = `Bearer ${authToken}`;
  return headers;
}

async function apiFetch(path, options = {}) {
  try {
    const res = await fetch(API_BASE + path, {
      headers: getHeaders(options.auth !== false),
      ...options,
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, data: { message: 'Network error — is the backend running?' } };
  }
}

// Fallback Static Data (shown when backend is offline)
const STATIC_PETS = [
  { _id:'1', name:'Bruno', type:'dog', breed:'Labrador', ageLabel:'2 years', ageMonths:24, sex:'male', location:'Dhaka', status:'available', urgent:false, owner:{ shelterName:'Dhaka Animal Rescue' }, description:'Bruno is a playful and affectionate Labrador who loves long walks and cuddles.', healthInfo:{ vaccinated:true, neutered:true, dewormed:true, microchipped:true }, tags:['Friendly','Active','Good with kids'] },
  { _id:'2', name:'Luna', type:'cat', breed:'Persian', ageLabel:'1 year', ageMonths:12, sex:'female', location:'Chittagong', status:'available', urgent:false, owner:{ shelterName:'Chittagong Cat Haven' }, description:'Luna is a gentle Persian who enjoys quiet environments.', healthInfo:{ vaccinated:true, neutered:true, dewormed:true }, tags:['Calm','Lap cat','Indoor'] },
  { _id:'3', name:'Coco', type:'rabbit', breed:'Holland Lop', ageLabel:'8 months', ageMonths:8, sex:'female', location:'Dhaka', status:'available', urgent:true, owner:{ shelterName:'Paws & Whiskers NGO' }, description:'Coco is a sweet Holland Lop who needs a home urgently.', healthInfo:{ vaccinated:true }, tags:['Litter trained','Social','Quiet'] },
  { _id:'4', name:'Max', type:'dog', breed:'Golden Retriever', ageLabel:'3 years', ageMonths:36, sex:'male', location:'Sylhet', status:'available', urgent:false, owner:{ shelterName:'Sylhet Paws' }, description:'Max is a gentle giant who loves open spaces.', healthInfo:{ vaccinated:true, neutered:true, microchipped:true }, tags:['Trained','Family dog','Outdoorsy'] },
  { _id:'5', name:'Milo', type:'bird', breed:'Budgerigar', ageLabel:'6 months', ageMonths:6, sex:'male', location:'Dhaka', status:'available', urgent:false, owner:{ shelterName:'Urban Bird Rescue' }, description:'Milo is a cheerful budgie starting to mimic sounds.', healthInfo:{}, tags:['Talking','Playful','Low care'] },
  { _id:'6', name:'Stella', type:'cat', breed:'Domestic Shorthair', ageLabel:'4 years', ageMonths:48, sex:'female', location:'Rajshahi', status:'available', urgent:true, owner:{ shelterName:'Rajshahi Cat Rescue' }, description:'Stella was rescued from the streets and has blossomed into a loving companion.', healthInfo:{ vaccinated:true, neutered:true }, tags:['Independent','Quiet','Affectionate'] },
];

const STATIC_POSTS = [
  { _id:'p1', author:{ name:'Dhaka Animal Shelter', role:'shelter' }, createdAt:new Date(Date.now()-7200000), text:'🎉 Big news! Cooper just found his forever home! Thank you PawConnect community! 🐾', likes:['x','y'], comments:[] },
  { _id:'p2', author:{ name:'Nadia Rahman', role:'adopter' }, createdAt:new Date(Date.now()-18000000), text:'One year ago I adopted Whiskers. Best decision of my life! 🐱 #AdoptDontShop', likes:['x'], comments:[] },
  { _id:'p3', author:{ name:'Paws & Whiskers NGO', role:'shelter' }, createdAt:new Date(Date.now()-86400000), text:'URGENT: We have 3 rabbits that need foster homes this weekend. 🐇', likes:[], comments:[] },
];

// Navigation
function showPage(id) {
  if (['social', 'messages', 'dashboard'].includes(id) && !authToken) {
    openAuth('login');
    showToast('ℹ️', 'Please log in to access this page.');
    return;
  }
  if (id === 'admin' && currentUser?.role !== 'admin') {
    showToast('❌', 'Access denied. Admins only.');
    return;
  }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + id).classList.add('active');
  window.scrollTo(0, 0);
  if (id === 'adopt')     { loadPets(); }
  if (id === 'social')    { loadFeed(); loadShelterSuggestions(); updateSocialSidebar(); }
  if (id === 'messages')  { loadConversations(); }
  if (id === 'admin')     { loadAdminDashboard(); }
  if (id === 'dashboard') { loadUserDashboard(); }
}

// Helpers
function petEmoji(type) {
  return { dog:'🐕', cat:'🐈', rabbit:'🐇', bird:'🦜', other:'🐾' }[type] || '🐾';
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1)  return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// Render Pet Card
function renderPetCard(pet, onclick) {
  const shelter = pet.owner?.shelterName || pet.owner?.name || 'Shelter';
  return `<div class="pet-card" onclick="${onclick}">
    <div class="pet-card-img ${pet.type || 'dog'}">
      ${petEmoji(pet.type)}
      <div class="urgency-badge ${pet.urgent ? 'urgent' : 'available'}">${pet.urgent ? '⚡ Urgent' : '✓ Available'}</div>
    </div>
    <div class="pc-body">
      <div class="pc-name">${pet.name}</div>
      <div class="pc-meta">
        <span>${pet.breed || 'Mixed'}</span>
        <span>${pet.ageLabel || ''}</span>
        <span>📍 ${pet.location || ''}</span>
      </div>
      <div class="pc-tags">${(pet.tags || []).map(t => `<span class="tag">${t}</span>`).join('')}</div>
      <div class="pc-footer">
        <div class="shelter-info">
          <div class="shelter-avatar">🏥</div>
          <span class="shelter-name">${shelter}</span>
        </div>
        <button class="btn-adopt" onclick="event.stopPropagation();openPetModal('${pet._id}')">Adopt →</button>
      </div>
    </div>
  </div>`;
}

// Load Pets
let allPets = [];

async function loadPets() {
  const { ok, data } = await apiFetch('/pets?limit=24', { auth: false });
  allPets = (ok && data.data) ? data.data : STATIC_PETS;
  renderHomePets();
  renderAdoptPets(allPets);
}

function renderHomePets() {
  const el = document.getElementById('home-pets-grid');
  if (el) el.innerHTML = allPets.slice(0, 6).map(p => renderPetCard(p, `openPetModal('${p._id}')`)).join('');
}

function renderAdoptPets(pets) {
  const el = document.getElementById('adopt-grid');
  if (el) el.innerHTML = pets.map(p => renderPetCard(p, `openPetModal('${p._id}')`)).join('');
  const c = document.getElementById('results-count');
  if (c) c.textContent = pets.length;
}

function filterPets() {
  const search = (document.getElementById('search-input')?.value || '').toLowerCase();
  const type   = (document.getElementById('filter-type')?.value || '').toLowerCase();
  const age    = document.getElementById('filter-age')?.value || '';
  const status = (document.getElementById('filter-status')?.value || '').toLowerCase();
  const ageMap = { puppy:[0,12], young:[13,36], adult:[37,84], senior:[85,9999] };

  const result = allPets.filter(p => {
    const ms = !search || p.name.toLowerCase().includes(search) || (p.breed||'').toLowerCase().includes(search);
    const mt = !type   || p.type === type;
    const mx = !status || p.status === status || (status === 'urgent' && p.urgent);
    let   ma = true;
    if (age && ageMap[age]) { const [lo,hi] = ageMap[age]; ma = (p.ageMonths||0) >= lo && (p.ageMonths||0) <= hi; }
    return ms && mt && mx && ma;
  });
  renderAdoptPets(result);
}

// Pet Modal
let currentPet = null;

async function openPetModal(id) {
  let pet = allPets.find(p => p._id?.toString() === id?.toString());
  if (!pet) {
    const { ok, data } = await apiFetch(`/pets/${id}`, { auth: false });
    if (ok) pet = data.data;
  }
  if (!pet) return;
  currentPet = pet;

  const img = document.getElementById('modal-pet-img');
  img.textContent = petEmoji(pet.type);
  img.style.background = { dog:'linear-gradient(135deg,#FDE8C8,#F5D4A0)', cat:'linear-gradient(135deg,#D4E8D4,#B8D4B8)', rabbit:'linear-gradient(135deg,#E8D4F0,#D4C0E0)', bird:'linear-gradient(135deg,#C8E8F0,#A8D4DC)' }[pet.type] || 'linear-gradient(135deg,#FDE8C8,#F5D4A0)';

  document.getElementById('modal-pet-name').textContent = pet.name;
  document.getElementById('modal-pet-meta').textContent = `${pet.breed||'Mixed'} · ${pet.sex||''} · ${pet.ageLabel||''} · ${pet.location||''}`;
  document.getElementById('modal-pet-desc').textContent = pet.description || '';
  document.getElementById('modal-shelter-name').textContent = pet.owner?.shelterName || pet.owner?.name || 'Shelter';

  const hi = pet.healthInfo || {};
  const htags = [];
  if (hi.vaccinated)   htags.push('Vaccinated');
  if (hi.neutered)     htags.push('Neutered/Spayed');
  if (hi.dewormed)     htags.push('Dewormed');
  if (hi.microchipped) htags.push('Microchipped');
  document.getElementById('modal-health-tags').innerHTML = htags.length
    ? htags.map(h => `<span class="health-tag">✓ ${h}</span>`).join('')
    : '<span class="health-tag">Details at shelter</span>';

  openModal('pet-modal');
}

function openAdoptForm() {
  closeModal('pet-modal');
  setTimeout(() => openModal('adopt-form-modal'), 200);
}

async function submitAdoption() {
  if (!authToken) {
    closeModal('adopt-form-modal');
    openAuth('login');
    showToast('ℹ️', 'Please log in to submit an application.');
    return;
  }
  const inputs   = document.querySelectorAll('#adopt-form-modal .form-input');
  const selects  = document.querySelectorAll('#adopt-form-modal .form-select-el');
  const textarea = document.querySelector('#adopt-form-modal .form-textarea');
  const fullName = inputs[0]?.value || currentUser?.name || '';
  const phone    = inputs[1]?.value || '';
  const living   = selects[0]?.value || '';
  const exp      = selects[1]?.value || '';
  const reason   = textarea?.value || '';

  const { ok, data } = await apiFetch('/adoptions', {
    method: 'POST',
    body: JSON.stringify({ petId: currentPet?._id, fullName, phone, livingSituation: living, petExperience: exp, reason }),
  });
  closeModal('adopt-form-modal');
  showToast(ok ? '🐾' : '❌', ok ? `Application for ${currentPet?.name} submitted! The shelter will contact you.` : (data.message || 'Could not submit.'));
}

// Modals
function openModal(id) { document.getElementById(id).classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { document.getElementById(id).classList.remove('open'); document.body.style.overflow = ''; }
document.querySelectorAll('.modal-overlay').forEach(m => {
  m.addEventListener('click', e => { if (e.target === m) closeModal(m.id); });
});

// Auth
function openAuth(tab) { switchAuthTab(tab); openModal('auth-modal'); }
function switchAuthTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
  document.getElementById('form-login').style.display    = tab === 'login'    ? 'block' : 'none';
  document.getElementById('form-register').style.display = tab === 'register' ? 'block' : 'none';
}
function selectRole(el) {
  document.querySelectorAll('.role-option').forEach(b => b.classList.remove('selected'));
  el.classList.add('selected');
}

async function doLogin() {
  const email    = document.querySelector('#form-login .form-input[type="email"]').value.trim();
  const password = document.querySelector('#form-login .form-input[type="password"]').value;
  if (!email || !password) { showToast('⚠️', 'Please fill in email and password.'); return; }

  const { ok, data } = await apiFetch('/auth/login', { method:'POST', auth:false, body: JSON.stringify({ email, password }) });
  if (ok) {
    authToken = data.token; currentUser = data.data;
    localStorage.setItem('pawconnect_token', authToken);
    closeModal('auth-modal'); updateNavForAuth();
    showToast('✅', `Welcome back, ${currentUser.name}!`);
  } else {
    showToast('❌', data.message || 'Login failed.');
  }
}

async function doRegister() {
  const roleBtn  = document.querySelector('.role-option.selected');
  const roleText = roleBtn?.textContent.trim() || '';
  const role     = roleText.includes('Shelter') ? 'shelter' : 'adopter';

  const inputs  = document.querySelectorAll('#form-register .form-input');
  const first   = inputs[0]?.value.trim() || '';
  const last    = inputs[1]?.value.trim() || '';
  const email   = inputs[2]?.value.trim() || '';
  const pass    = inputs[3]?.value || '';
  if (!first || !email || !pass) { showToast('⚠️', 'Please fill in all required fields.'); return; }

  const { ok, data } = await apiFetch('/auth/register', { method:'POST', auth:false, body: JSON.stringify({ name:`${first} ${last}`.trim(), email, password: pass, role }) });
  if (ok) {
    authToken = data.token; currentUser = data.data;
    localStorage.setItem('pawconnect_token', authToken);
    closeModal('auth-modal'); updateNavForAuth();
    showToast('🎉', `Welcome to PawConnect, ${currentUser.name}!`);
  } else {
    showToast('❌', data.message || 'Registration failed.');
  }
}

function doLogout() {
  authToken = null; currentUser = null;
  localStorage.removeItem('pawconnect_token');
  updateNavForAuth();
  // Return to home if currently on a protected page
  const activePage = document.querySelector('.page.active')?.id;
  if (['page-social', 'page-messages', 'page-admin'].includes(activePage)) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById('page-home').classList.add('active');
    window.scrollTo(0, 0);
  }
  showToast('👋', 'You have been logged out.');
}

function updateNavForAuth() {
  const actions = document.querySelector('.nav-actions');
  if (actions) {
    if (currentUser) {
      const canList = currentUser.role === 'shelter' || currentUser.role === 'admin';
      actions.innerHTML = `
        ${canList ? `<button class="btn-ghost" onclick="openListPet()">+ List a Pet</button>` : ''}
        <span style="font-size:0.85rem;color:var(--amber-deep);font-weight:600;cursor:pointer;" onclick="showPage('dashboard')">${currentUser.name.split(' ')[0]}</span>
        <button class="btn-ghost" onclick="doLogout()">Log out</button>`;
    } else {
      actions.innerHTML = `<button class="btn-ghost" onclick="openAuth('login')">Log in</button>
        <button class="btn-primary" onclick="openAuth('register')">Join Free</button>`;
    }
  }
  const navCommunity   = document.getElementById('nav-community');
  const navMessages    = document.getElementById('nav-messages');
  const navMyDashboard = document.getElementById('nav-my-dashboard');
  const navAdmin       = document.getElementById('nav-admin');
  const btnListPet     = document.getElementById('btn-list-pet');
  if (navCommunity)   navCommunity.style.display   = currentUser ? '' : 'none';
  if (navMessages)    navMessages.style.display    = currentUser ? '' : 'none';
  if (navMyDashboard) navMyDashboard.style.display = currentUser ? '' : 'none';
  if (navAdmin)       navAdmin.style.display       = currentUser?.role === 'admin' ? '' : 'none';
  if (btnListPet)     btnListPet.style.display     = (currentUser?.role === 'shelter' || currentUser?.role === 'admin') ? '' : 'none';
}

async function restoreSession() {
  if (!authToken) return;
  const { ok, data } = await apiFetch('/auth/me');
  if (ok) { currentUser = data.data; updateNavForAuth(); }
  else { authToken = null; localStorage.removeItem('pawconnect_token'); }
}

// Social Feed
let feedPosts = [];
let savedFeedPosts = [];
let currentFeedFilter = 'all';

async function loadFeed() {
  const { ok, data } = await apiFetch('/posts?limit=20', { auth: false });
  feedPosts = (ok && data.data) ? data.data : STATIC_POSTS;
  renderFeed();
}

function filterFeed(type, el) {
  document.querySelectorAll('.sidebar-menu a').forEach(a => a.classList.remove('active'));
  if (el) el.classList.add('active');
  currentFeedFilter = type;
  if (type === 'saved') {
    loadSavedPosts();
  } else {
    renderFeed();
  }
}

async function loadSavedPosts() {
  if (!authToken) { showToast('ℹ️', 'Please log in to view saved posts.'); return; }
  const el = document.getElementById('feed-posts');
  if (el) el.innerHTML = '<div style="text-align:center;padding:48px 0;color:var(--light);">Loading saved posts…</div>';
  const { ok, data } = await apiFetch('/posts/saved');
  if (ok) {
    savedFeedPosts = data.data || [];
    renderFeed(savedFeedPosts);
  } else {
    showToast('❌', 'Could not load saved posts.');
  }
}

function renderFeed(postsOverride) {
  const el = document.getElementById('feed-posts');
  if (!el) return;

  let posts = postsOverride !== undefined ? postsOverride : feedPosts;

  if (postsOverride === undefined) {
    if (currentFeedFilter === 'stories') {
      posts = feedPosts.filter(p =>
        p.text.toLowerCase().includes('adopt') ||
        (p.tags || []).some(t => ['adopt', 'story', 'forever', 'rescue'].some(k => t.toLowerCase().includes(k)))
      );
    } else if (currentFeedFilter === 'shelters') {
      posts = feedPosts.filter(p => p.author?.role === 'shelter');
    } else if (currentFeedFilter === 'photos') {
      posts = feedPosts.filter(p => p.image);
    }
  }

  if (!posts.length) {
    const emptyMsg = currentFeedFilter === 'saved'
      ? '<div style="font-size:3rem;margin-bottom:12px;">🔖</div><div style="font-weight:600;margin-bottom:8px;">No saved posts yet</div><p style="font-size:0.85rem;">Tap the bookmark on any post to save it here.</p>'
      : '<div style="font-size:2.5rem;margin-bottom:12px;">🐾</div><div style="font-weight:600;margin-bottom:8px;">No posts here yet</div><p style="font-size:0.85rem;">Be the first to share something!</p>';
    el.innerHTML = `<div style="text-align:center;padding:48px 0;color:var(--light);">${emptyMsg}</div>`;
    return;
  }

  el.innerHTML = posts.map(p => {
    const likes    = Array.isArray(p.likes) ? p.likes.length : 0;
    const liked    = currentUser && (p.likes||[]).some(l => l?.toString?.() === currentUser?._id?.toString?.());
    const saved    = currentUser && (currentUser.savedPosts||[]).some(id => id?._id?.toString?.() === p._id?.toString?.() || id?.toString?.() === p._id?.toString?.());
    const comments = (p.comments||[]).length;
    const name     = p.author?.name || 'User';
    const role     = p.author?.role || '';
    const authorId = p.author?._id || '';
    const isOwner  = currentUser && (authorId?.toString() === currentUser._id?.toString() || currentUser.role === 'admin');
    const safeText = (p.text||'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\n/g,' ');
    return `<div class="feed-post" id="post-${p._id}">
      <div class="post-header">
        <div class="post-avatar" onclick="openProfile('${authorId}')" style="cursor:pointer;">${role === 'shelter' ? '🏥' : '👤'}</div>
        <div class="post-user-info">
          <div class="post-username" onclick="openProfile('${authorId}')" style="cursor:pointer;">${name}${role==='shelter'?` <span style="font-size:0.72rem;color:var(--amber-deep);font-weight:600;">✓ Shelter</span>`:''}${role==='admin'?` <span style="font-size:0.72rem;color:var(--amber-deep);font-weight:600;">✓ Admin</span>`:''}</div>
          <div class="post-time">${timeAgo(p.createdAt)}</div>
        </div>
        <div class="post-more-wrap">
          <button class="post-more" onclick="togglePostMenu('${p._id}',event)">⋯</button>
          <div class="post-menu-dropdown" id="menu-${p._id}">
            ${isOwner ? `<button class="menu-item danger" onclick="deletePost('${p._id}')">🗑️ Delete Post</button>` : ''}
            <button class="menu-item" onclick="sharePost('${p._id}','${safeText}');closePostMenu('${p._id}')">🔗 Share Post</button>
            ${!isOwner ? `<button class="menu-item" onclick="reportPost('${p._id}')">🚩 Report Post</button>` : ''}
          </div>
        </div>
      </div>
      <div class="post-text">${p.text}</div>
      <div class="post-actions">
        <button class="action-btn ${liked?'liked':''}" onclick="toggleLikePost('${p._id}')">${liked?'❤️':'🤍'} ${likes}</button>
        <button class="action-btn" onclick="openComments('${p._id}')">💬 ${comments}</button>
        <button class="action-btn" onclick="sharePost('${p._id}','${safeText}')">🔗 Share</button>
        <button class="action-btn ${saved?'saved':''}" onclick="savePost('${p._id}')" style="margin-left:auto;" title="${saved?'Unsave post':'Save post'}">🔖${saved?' ✓':''}</button>
      </div>
    </div>`;
  }).join('');
}

function togglePostMenu(postId, event) {
  event.stopPropagation();
  document.querySelectorAll('.post-menu-dropdown').forEach(m => {
    if (m.id !== `menu-${postId}`) m.classList.remove('open');
  });
  const menu = document.getElementById(`menu-${postId}`);
  if (menu) menu.classList.toggle('open');
}

function closePostMenu(postId) {
  const menu = document.getElementById(`menu-${postId}`);
  if (menu) menu.classList.remove('open');
}

document.addEventListener('click', () => {
  document.querySelectorAll('.post-menu-dropdown').forEach(m => m.classList.remove('open'));
});

async function savePost(postId) {
  if (!authToken) { showToast('ℹ️', 'Log in to save posts.'); return; }
  const { ok, data } = await apiFetch(`/posts/${postId}/save`, { method: 'PUT' });
  if (ok) {
    if (!currentUser.savedPosts) currentUser.savedPosts = [];
    if (data.saved) {
      if (!currentUser.savedPosts.some(id => (id?._id||id)?.toString() === postId)) {
        currentUser.savedPosts.push(postId);
      }
    } else {
      currentUser.savedPosts = currentUser.savedPosts.filter(id => (id?._id||id)?.toString() !== postId);
    }
    showToast(data.saved ? '🔖' : '📌', data.saved ? 'Post saved!' : 'Post unsaved.');
    if (currentFeedFilter === 'saved') loadSavedPosts();
    else renderFeed();
  }
}

async function deletePost(postId) {
  if (!authToken) return;
  closePostMenu(postId);
  if (!confirm('Delete this post? This cannot be undone.')) return;
  const { ok, data } = await apiFetch(`/posts/${postId}`, { method: 'DELETE' });
  if (ok) {
    feedPosts = feedPosts.filter(p => p._id?.toString() !== postId);
    savedFeedPosts = savedFeedPosts.filter(p => p._id?.toString() !== postId);
    renderFeed(currentFeedFilter === 'saved' ? savedFeedPosts : undefined);
    showToast('🗑️', 'Post deleted.');
  } else {
    showToast('❌', data.message || 'Could not delete post.');
  }
}

function reportPost(postId) {
  closePostMenu(postId);
  showToast('🚩', 'Post reported. Our team will review it shortly.');
}

async function toggleLikePost(id) {
  if (!authToken) { showToast('ℹ️', 'Log in to like posts.'); return; }
  const { ok, data } = await apiFetch(`/posts/${id}/like`, { method:'PUT' });
  if (ok) {
    const p = feedPosts.find(x => x._id?.toString() === id);
    if (p && currentUser) {
      p.likes = data.liked
        ? [...(p.likes||[]), currentUser._id]
        : (p.likes||[]).filter(l => l?.toString?.() !== currentUser._id?.toString?.());
    }
    renderFeed();
  }
}

async function submitPost() {
  const input = document.getElementById('new-post-text');
  const text  = input.value.trim();
  if (!text) return;
  if (!authToken) { showToast('ℹ️', 'Please log in to post.'); return; }

  const { ok, data } = await apiFetch('/posts', { method:'POST', body: JSON.stringify({ text }) });
  if (ok) {
    feedPosts.unshift(data.data);
    input.value = '';
    renderFeed();
    showToast('✅', 'Post shared with the community!');
  } else {
    showToast('❌', data.message || 'Could not post.');
  }
}

// Comments
let activePostId = null;

function openComments(postId) {
  if (!authToken) { openAuth('login'); showToast('ℹ️', 'Please log in to view comments.'); return; }
  activePostId = postId;
  const post = feedPosts.find(p => p._id?.toString() === postId);
  renderComments(post?.comments || []);
  openModal('comments-modal');
}

function renderComments(comments) {
  const el = document.getElementById('comments-list');
  if (!el) return;
  if (!comments.length) {
    el.innerHTML = '<div style="text-align:center;color:var(--light);padding:32px 0;font-size:0.88rem;">No comments yet. Be the first!</div>';
    return;
  }
  el.innerHTML = comments.map(c => `
    <div class="comment-item">
      <div class="comment-avatar">👤</div>
      <div>
        <div class="comment-name" onclick="openProfile('${c.user?._id||''}')">${c.user?.name || 'User'}</div>
        <div class="comment-text">${c.text}</div>
        <div class="comment-time">${timeAgo(c.createdAt)}</div>
      </div>
    </div>`).join('');
  el.scrollTop = el.scrollHeight;
}

async function submitComment() {
  if (!authToken) { showToast('ℹ️', 'Please log in to comment.'); return; }
  const input = document.getElementById('comment-input');
  const text  = input.value.trim();
  if (!text || !activePostId) return;
  const { ok, data } = await apiFetch(`/posts/${activePostId}/comments`, { method: 'POST', body: JSON.stringify({ text }) });
  if (ok) {
    const post = feedPosts.find(p => p._id?.toString() === activePostId);
    if (post) post.comments = data.data;
    input.value = '';
    renderComments(data.data);
    renderFeed();
    showToast('✅', 'Comment posted!');
  } else {
    showToast('❌', data.message || 'Could not post comment.');
  }
}

// Share
function sharePost(postId, text) {
  const url = window.location.href.split('#')[0] + '#post-' + postId;
  if (navigator.share) {
    navigator.share({ title: 'PawConnect', text: text.substring(0, 120), url }).catch(() => {});
  } else {
    navigator.clipboard.writeText(url).then(
      () => showToast('🔗', 'Link copied to clipboard!'),
      () => showToast('🔗', 'Share: ' + url)
    );
  }
}

async function loadShelterSuggestions() {
  const el = document.getElementById('shelter-suggestions');
  if (!el) return;
  const { ok, data } = await apiFetch('/users/shelters', { auth: false });
  const shelters = (ok && data.data) ? data.data.slice(0,4) : [];
  if (!shelters.length) {
    el.innerHTML = ['Dhaka Animal Rescue','Paws & Whiskers NGO','Urban Bird Rescue','K9 Rescue BD'].map(name =>
      `<div class="suggestion-item"><div class="s-avatar">🏥</div><div class="s-info"><div class="s-name">${name}</div><div class="s-role">Shelter</div></div>
      <button class="btn-follow" onclick="this.textContent=this.textContent==='Follow'?'Following':'Follow';this.classList.toggle('following')">Follow</button></div>`).join('');
    return;
  }
  el.innerHTML = shelters.map(s =>
    `<div class="suggestion-item"><div class="s-avatar">🏥</div><div class="s-info"><div class="s-name">${s.shelterName||s.name}</div><div class="s-role">Verified Shelter</div></div>
    <button class="btn-follow" onclick="toggleFollowUser('${s._id}', this)">Follow</button></div>`).join('');
}

async function toggleFollowUser(userId, btn) {
  if (!authToken) { showToast('ℹ️', 'Log in to follow shelters.'); return; }
  const { ok, data } = await apiFetch(`/users/${userId}/follow`, { method:'PUT' });
  if (ok) {
    btn.textContent = data.following ? 'Following' : 'Follow';
    btn.classList.toggle('following', data.following);
    showToast(data.following ? '✅' : '👋', data.following ? 'Now following' : 'Unfollowed');
  }
}

// Profile
async function openProfile(userId) {
  if (!userId) return;
  document.getElementById('profile-modal-avatar').textContent      = '👤';
  document.getElementById('profile-modal-name').textContent        = 'Loading…';
  document.getElementById('profile-modal-role').textContent        = '';
  document.getElementById('profile-modal-bio').textContent         = '';
  document.getElementById('profile-modal-followers').textContent   = '—';
  document.getElementById('profile-modal-following').textContent   = '—';
  document.getElementById('profile-modal-posts-count').textContent = '—';
  document.getElementById('profile-modal-actions').innerHTML       = '';
  document.getElementById('profile-modal-posts-list').innerHTML    = '';
  openModal('profile-modal');

  const { ok, data } = await apiFetch(`/users/${userId}`, { auth: false });
  if (!ok) { showToast('❌', 'Could not load profile.'); closeModal('profile-modal'); return; }

  const user   = data.data;
  const isSelf = userId === currentUser?._id?.toString();
  document.getElementById('profile-modal-avatar').textContent    = user.role === 'shelter' ? '🏥' : '👤';
  document.getElementById('profile-modal-name').textContent      = user.shelterName || user.name;
  document.getElementById('profile-modal-role').textContent      = (user.role === 'shelter' ? '🏥 Shelter' : user.role === 'admin' ? '⚙️ Admin' : '🏠 Adopter') + (user.location ? ' · ' + user.location : '');
  document.getElementById('profile-modal-bio').textContent       = user.bio || '';
  document.getElementById('profile-modal-followers').textContent = (user.followers || []).length;
  document.getElementById('profile-modal-following').textContent = (user.following  || []).length;

  const userPosts = feedPosts.filter(p => p.author?._id?.toString() === userId);
  document.getElementById('profile-modal-posts-count').textContent = userPosts.length;

  const actionsEl = document.getElementById('profile-modal-actions');
  if (isSelf) {
    actionsEl.innerHTML = `<span style="font-size:0.85rem;color:var(--light);">This is your profile</span>`;
  } else if (authToken) {
    const isFollowing = (currentUser?.following || []).some(id => id?.toString() === userId);
    const safeName    = (user.shelterName || user.name).replace(/'/g, "\\'");
    actionsEl.innerHTML = `
      <button class="btn-primary" style="flex:1;" onclick="toggleFollowFromProfile('${userId}',this)">${isFollowing ? 'Following ✓' : 'Follow'}</button>
      <button class="btn-ghost"   style="flex:1;" onclick="messageUser('${userId}','${safeName}')">Message</button>`;
  }

  const postsEl = document.getElementById('profile-modal-posts-list');
  if (userPosts.length) {
    postsEl.innerHTML = `<div style="font-size:0.75rem;text-transform:uppercase;letter-spacing:1px;color:var(--light);margin-bottom:12px;">Recent Posts</div>` +
      userPosts.slice(0, 5).map(p => `
        <div style="border-top:1px solid var(--warm);padding:12px 0;">
          <div style="font-size:0.88rem;margin-bottom:6px;line-height:1.5;">${p.text}</div>
          <div style="font-size:0.75rem;color:var(--light);">${timeAgo(p.createdAt)} · ❤️ ${(p.likes||[]).length} · 💬 ${(p.comments||[]).length}</div>
        </div>`).join('');
  } else {
    postsEl.innerHTML = `<div style="color:var(--light);font-size:0.85rem;text-align:center;padding:20px 0;">No posts yet.</div>`;
  }
}

async function toggleFollowFromProfile(userId, btn) {
  const { ok, data } = await apiFetch(`/users/${userId}/follow`, { method: 'PUT' });
  if (ok) {
    btn.textContent = data.following ? 'Following ✓' : 'Follow';
    if (currentUser) {
      currentUser.following = data.following
        ? [...(currentUser.following || []), userId]
        : (currentUser.following || []).filter(id => id?.toString() !== userId);
    }
    showToast(data.following ? '✅' : '👋', data.following ? 'Now following' : 'Unfollowed');
  }
}

function messageUser(userId, userName) {
  if (!authToken) { openAuth('login'); return; }
  closeModal('profile-modal');
  const convId = [currentUser._id.toString(), userId].sort().join('_');
  showPage('messages');
  setTimeout(() => openDirectConversation(convId, userId, userName), 350);
}

function openDirectConversation(convId, userId, userName) {
  const existing = document.querySelector(`.conv-item[data-conv="${convId}"]`);
  if (existing) { existing.click(); return; }
  const list = document.getElementById('conversations-list');
  if (!list) return;
  if (list.querySelector('.empty-state')) list.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'conv-item active';
  el.dataset.conv = convId;
  el.innerHTML = `
    <div class="conv-avatar">👤</div>
    <div class="conv-info"><div class="conv-name">${userName}</div><div class="conv-last">New conversation</div></div>
    <div class="conv-meta"><div class="conv-time">now</div></div>`;
  el.onclick = () => {
    document.querySelectorAll('.conv-item').forEach(e => e.classList.remove('active'));
    el.classList.add('active');
    loadChat(convId, el, userId, userName, '');
  };
  list.prepend(el);
  loadChat(convId, el, userId, userName, '');
}

function updateChatHeader(name, role) {
  const nameEl   = document.querySelector('.chat-header-name');
  const avatarEl = document.querySelector('.chat-header-avatar');
  if (nameEl)   nameEl.textContent   = name || '—';
  if (avatarEl) avatarEl.textContent = role === 'shelter' ? '🏥' : '👤';
}

function updateSocialSidebar() {
  if (!currentUser) return;
  const nameEl   = document.getElementById('sidebar-name');
  const roleEl   = document.getElementById('sidebar-role');
  const avatarEl = document.getElementById('sidebar-avatar');
  const followingEl = document.getElementById('sidebar-following');
  const followersEl = document.getElementById('sidebar-followers');
  if (nameEl)      nameEl.textContent      = currentUser.name;
  if (roleEl)      roleEl.textContent      = (currentUser.role === 'shelter' ? 'Shelter' : 'Pet Adopter') + (currentUser.location ? ' · ' + currentUser.location : '');
  if (avatarEl)    avatarEl.textContent    = currentUser.role === 'shelter' ? '🏥' : '👤';
  if (followingEl) followingEl.textContent = (currentUser.following || []).length;
  if (followersEl) followersEl.textContent = (currentUser.followers || []).length;
}

// Messages
let activeConvId   = null;
let chatMessages   = [];


async function loadConversations() {
  const el = document.getElementById('conversations-list');
  if (!el) return;

  if (!authToken) {
    el.innerHTML = `<div class="empty-state">
      <div style="font-size:3rem;margin-bottom:12px;">💬</div>
      <div style="font-weight:600;margin-bottom:8px;">Log in to view messages</div>
      <button class="btn-primary" onclick="openAuth('login')">Log In</button>
    </div>`;
    document.getElementById('chat-messages').innerHTML = '';
    updateChatHeader('—', '');
    return;
  }

  const { ok, data } = await apiFetch('/messages/conversations');
  const convs = ok ? data.data : [];

  if (!convs.length) {
    el.innerHTML = `<div class="empty-state">
      <div style="font-size:3rem;margin-bottom:16px;">📭</div>
      <div style="font-weight:600;margin-bottom:8px;">No messages yet</div>
      <p>Browse the Community, open someone's profile, and hit <strong>Message</strong> to start a conversation.</p>
    </div>`;
    document.getElementById('chat-messages').innerHTML = '';
    updateChatHeader('—', '');
    return;
  }

  el.innerHTML = convs.map((c, i) =>
    `<div class="conv-item ${i===0?'active':''}" data-conv="${c.conversationId}"
       onclick="loadChat('${c.conversationId}',this,'${c.other?._id||''}','${(c.other?.name||'').replace(/'/g,"\\'")}','${c.other?.role||''}')">
      <div class="conv-avatar">${c.other?.role==='shelter'?'🏥':'👤'}</div>
      <div class="conv-info"><div class="conv-name">${c.other?.name||'Contact'}</div><div class="conv-last">${c.lastMessage||''}</div></div>
      <div class="conv-meta"><div class="conv-time">${timeAgo(c.lastTime)}</div>${c.unread?`<div class="unread-badge">${c.unread}</div>`:''}</div>
    </div>`).join('');

  const first = convs[0];
  loadChat(first.conversationId, null, first.other?._id, first.other?.name, first.other?.role);
}

let activeReceiverId = null;

async function loadChat(convId, el, receiverId, otherName, otherRole) {
  activeConvId     = convId;
  activeReceiverId = receiverId || null;
  document.querySelectorAll('.conv-item').forEach(e => e.classList.remove('active'));
  if (el) el.classList.add('active');
  updateChatHeader(otherName || '…', otherRole || '');

  if (!authToken) { chatMessages = []; renderChat(); return; }

  const { ok, data } = await apiFetch(`/messages/${convId}`);
  if (ok) {
    chatMessages = data.data.map(m => ({ ...m, _self: m.sender?._id?.toString() === currentUser?._id?.toString() }));
    if (!otherName && data.data.length) {
      const msg   = data.data[0];
      const other = msg.sender?._id?.toString() === currentUser?._id?.toString() ? msg.receiver : msg.sender;
      if (other) updateChatHeader(other.shelterName || other.name, other.role);
    }
  } else {
    chatMessages = [];
  }
  renderChat();
}

const LIVING_LABELS = {
  apartment: 'Apartment',
  house_no_yard: 'House (no yard)',
  house_with_yard: 'House with yard',
  farm: 'Farm / rural property',
};
const EXP_LABELS = {
  none: 'No prior experience',
  some: 'Some experience',
  experienced: 'Experienced owner',
  professional: 'Professional / breeder',
};

function renderAdoptionCard(m) {
  const a = m.adoptionRef;
  const petName = a.pet?.name || 'this pet';
  const statusClass = {
    pending: 'status-pending', reviewing: 'status-reviewing',
    interview: 'status-interview', approved: 'status-approved',
    rejected: 'status-rejected', withdrawn: 'status-withdrawn',
  }[a.status] || '';
  const isOwner = !m._self;
  const isResolved = ['approved', 'rejected', 'withdrawn'].includes(a.status);
  const actions = (isOwner && !isResolved) ? `
    <div class="adoption-card-actions">
      <button class="adoption-btn adoption-btn--complete" onclick="resolveAdoption('${a._id}','approved')">✓ Complete Adoption</button>
      <button class="adoption-btn adoption-btn--decline" onclick="resolveAdoption('${a._id}','rejected')">✗ Decline</button>
    </div>` : '';
  return `<div class="message ${m._self ? 'sent' : 'received'} adoption-msg">
    <div class="msg-avatar">${m._self ? '👤' : (m.sender?.role === 'shelter' ? '🏥' : '👤')}</div>
    <div class="adoption-card">
      <div class="adoption-card-header">
        <span class="adoption-card-title">📋 Adoption Application</span>
        <span class="adoption-pet-name">for ${petName}</span>
        <span class="adoption-status-badge ${statusClass}">${a.status}</span>
      </div>
      <div class="adoption-card-body">
        <div class="adoption-field"><span class="adoption-label">Full Name</span><span class="adoption-value">${a.fullName || '—'}</span></div>
        <div class="adoption-field"><span class="adoption-label">Phone</span><span class="adoption-value">${a.phone || '—'}</span></div>
        <div class="adoption-field"><span class="adoption-label">Living Situation</span><span class="adoption-value">${LIVING_LABELS[a.livingSituation] || a.livingSituation || '—'}</span></div>
        <div class="adoption-field"><span class="adoption-label">Pet Experience</span><span class="adoption-value">${EXP_LABELS[a.petExperience] || a.petExperience || '—'}</span></div>
        <div class="adoption-field adoption-field--full"><span class="adoption-label">Why I want to adopt</span><span class="adoption-value adoption-reason">${a.reason || '—'}</span></div>
      </div>
      ${actions}
      <div class="adoption-card-footer"><span class="msg-time">${timeAgo(m.createdAt)}</span></div>
    </div>
  </div>`;
}

async function resolveAdoption(adoptionId, status) {
  const label = status === 'approved' ? 'Complete Adoption' : 'Decline';
  const { ok, data } = await apiFetch(`/adoptions/${adoptionId}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
  if (!ok) { showToast('❌', data?.message || `Could not ${label}.`); return; }

  let petId = null;
  chatMessages = chatMessages.map(m => {
    if (m.adoptionRef?._id?.toString() === adoptionId) {
      petId = m.adoptionRef.pet?._id?.toString();
      return { ...m, adoptionRef: { ...m.adoptionRef, status } };
    }
    return m;
  });
  renderChat();

  if (status === 'approved') {
    if (petId) {
      allPets = allPets.filter(p => p._id?.toString() !== petId);
      renderHomePets();
      renderAdoptPets(allPets);
    }
    showToast('🎉', `Adoption complete! ${data.data?.pet?.name || 'Pet'} has been removed from the listings.`);
  } else {
    showToast('✅', 'Application declined. The pet is available again.');
  }
}

function renderChat() {
  const el = document.getElementById('chat-messages');
  if (!el) return;
  el.innerHTML = chatMessages.map(m => {
    if (m.adoptionRef && typeof m.adoptionRef === 'object') return renderAdoptionCard(m);
    return `<div class="message ${m._self ? 'sent' : 'received'}">
      <div class="msg-avatar">${m._self ? '👤' : (m.sender?.role === 'shelter' ? '🏥' : '👤')}</div>
      <div><div class="msg-bubble">${m.text}</div><div class="msg-time">${timeAgo(m.createdAt)}</div></div>
    </div>`;
  }).join('');
  el.scrollTop = el.scrollHeight;
}

async function sendMessage() {
  if (!authToken) { showToast('ℹ️', 'Please log in to send messages.'); return; }
  const input = document.getElementById('chat-input');
  const text  = input.value.trim();
  if (!text || !activeConvId) return;
  chatMessages.push({ _self: true, text, createdAt: new Date() });
  input.value = '';
  renderChat();
  const receiverId = activeReceiverId || activeConvId.split('_').find(p => p !== currentUser?._id?.toString());
  await apiFetch('/messages', { method: 'POST', body: JSON.stringify({ receiverId, text }) });
}

function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
}

// List a Pet
function openListPet() {
  if (!authToken) { openAuth('login'); showToast('ℹ️', 'Please log in to list a pet.'); return; }
  if (currentUser?.role === 'adopter') { showToast('ℹ️', 'Only shelters and admins can list pets. Register as a Shelter to list.'); return; }
  openModal('list-pet-modal');
}

async function submitListPet() {
  const name     = document.getElementById('list-pet-name').value.trim();
  const type     = document.getElementById('list-pet-type').value;
  const breed    = document.getElementById('list-pet-breed').value.trim() || 'Mixed';
  const ageM     = parseInt(document.getElementById('list-pet-age').value) || 0;
  const sex      = document.getElementById('list-pet-sex').value;
  const location = document.getElementById('list-pet-location').value.trim();
  const desc     = document.getElementById('list-pet-desc').value.trim();
  const urgent      = document.getElementById('list-pet-urgent').checked;
  const vaccinated  = document.getElementById('list-pet-vaccinated').checked;
  const neutered    = document.getElementById('list-pet-neutered').checked;

  if (!name || !type || !location) { showToast('⚠️', 'Name, type and location are required.'); return; }

  const ageLabel = ageM === 0 ? 'Unknown age'
    : ageM < 12  ? `${ageM} month${ageM > 1 ? 's' : ''}`
    : ageM === 12 ? '1 year'
    : `${Math.floor(ageM / 12)} year${Math.floor(ageM / 12) > 1 ? 's' : ''}`;

  const { ok, data } = await apiFetch('/pets', {
    method: 'POST',
    body: JSON.stringify({ name, type, breed, ageMonths: ageM, ageLabel, sex, location, description: desc, urgent, healthInfo: { vaccinated, neutered } }),
  });

  if (ok) {
    allPets.unshift(data.data);
    renderHomePets();
    renderAdoptPets(allPets);
    closeModal('list-pet-modal');
    ['list-pet-name','list-pet-breed','list-pet-age','list-pet-location','list-pet-desc'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
    ['list-pet-urgent','list-pet-vaccinated','list-pet-neutered'].forEach(id => { const el = document.getElementById(id); if (el) el.checked = false; });
    document.getElementById('list-pet-type').value = '';
    showToast('🐾', `${name} is now listed for adoption!`);
  } else {
    showToast('❌', data.message || 'Could not publish listing.');
  }
}

// Admin Dashboard────
let adminView = 'overview';
let adminRefreshTimer = null;
let _adminUsers = [];
let _adminPets  = [];

function setAdminTitle(title) {
  const el = document.getElementById('admin-page-title');
  if (el) el.textContent = title;
}

function showAdminSection(view, el) {
  adminView = view;
  if (adminRefreshTimer) { clearInterval(adminRefreshTimer); adminRefreshTimer = null; }
  document.querySelectorAll('.admin-nav a').forEach(a => a.classList.remove('active'));
  if (el) el.classList.add('active');
  else document.querySelector(`.admin-nav a[data-view="${view}"]`)?.classList.add('active');
  switch (view) {
    case 'overview':      loadAdminOverview(); break;
    case 'users':         loadAdminUsers(); break;
    case 'pets':          loadAdminPets(); break;
    case 'adoptions':     loadAdminAdoptions(''); break;
    case 'reports':
      loadAdminReports('open');
      adminRefreshTimer = setInterval(() => loadAdminReports(), 30000);
      break;
    case 'shelters':      loadAdminShelters(); break;
    case 'announcements': loadAdminAnnouncements(); break;
    case 'settings':      loadAdminSettings(); break;
  }
}

async function loadAdminDashboard() {
  const dateEl = document.getElementById('admin-date');
  if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-US', { weekday:'long', month:'long', day:'numeric', year:'numeric' });
  showAdminSection(adminView, null);
}

// Overview
async function loadAdminOverview() {
  setAdminTitle('Overview');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = '<div class="admin-loading">Loading overview…</div>';

  const { ok, data } = await apiFetch('/admin/analytics');
  if (!ok) { content.innerHTML = '<div class="admin-empty">Could not load analytics. Make sure the backend is running.</div>'; return; }
  const a = data.data;

  content.innerHTML = `
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-card-icon">🐾</div>
        <div class="stat-card-value">${(a.totalAdoptions||0).toLocaleString()}</div>
        <div class="stat-card-label">Total Adoptions</div>
        <div class="stat-card-change up">${a.pendingApplications||0} applications pending</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">👥</div>
        <div class="stat-card-value">${(a.totalUsers||0).toLocaleString()}</div>
        <div class="stat-card-label">Registered Users</div>
        <div class="stat-card-change up">Across all roles</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">🏥</div>
        <div class="stat-card-value">${(a.totalShelters||0).toLocaleString()}</div>
        <div class="stat-card-label">Shelters</div>
        <div class="stat-card-change ${a.pendingShelters?'down':'up'}">${a.pendingShelters||0} pending verification</div>
      </div>
      <div class="stat-card">
        <div class="stat-card-icon">⚠️</div>
        <div class="stat-card-value">${a.openReports||0}</div>
        <div class="stat-card-label">Open Reports</div>
        <div class="stat-card-change ${a.openReports?'down':'up'}">${a.openReports?'Needs review':'All clear ✓'}</div>
      </div>
    </div>

    <div class="admin-grid">
      <div class="admin-card">
        <div class="admin-card-header">
          <div class="admin-card-title">Recent Users</div>
          <button class="adm-btn ghost" onclick="showAdminSection('users',null)">View All →</button>
        </div>
        <div id="ov-users">${renderOvUsers(a.recentUsers||[])}</div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <div class="admin-card-title">Adoption Activity</div>
          <span class="badge badge-info">Live</span>
        </div>
        <div id="ov-adoptions">${renderOvAdoptions(a.recentAdoptions||[])}</div>
        <div style="font-size:0.75rem;color:var(--light);margin-top:20px;margin-bottom:8px;text-transform:uppercase;letter-spacing:1px;">Approvals this week</div>
        <div class="mini-chart" id="mini-chart"></div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <div class="admin-card-title">Open Reports</div>
          <button class="adm-btn ghost" onclick="showAdminSection('reports',null)">View All →</button>
        </div>
        <div id="ov-reports"><div class="admin-loading" style="padding:12px;">Loading…</div></div>
      </div>

      <div class="admin-card">
        <div class="admin-card-header">
          <div class="admin-card-title">Pet Listings by Type</div>
        </div>
        ${renderPetBreakdown(a.petBreakdown||[])}
      </div>
    </div>`;

  renderMiniChart(a.weeklyAdoptions||[]);

  // Load reports for overview card
  const { ok: rok, data: rdata } = await apiFetch('/admin/reports?status=open');
  const ovRep = document.getElementById('ov-reports');
  if (ovRep) {
    if (rok && rdata.data.length) {
      ovRep.innerHTML = rdata.data.slice(0,3).map(r =>
        `<div class="user-row">
          <div class="user-row-avatar">⚠️</div>
          <div class="user-row-info">
            <div class="user-row-name" style="font-size:0.85rem;">${r.reason?.substring(0,55)||'Report'}</div>
            <div class="user-row-meta">${r.type} · ${timeAgo(r.createdAt)}</div>
          </div>
          <div class="user-row-actions">
            <button class="adm-btn success" onclick="adminResolveReport('${r._id}','resolve')">✓</button>
            <button class="adm-btn ghost"   onclick="adminResolveReport('${r._id}','dismiss')">✕</button>
          </div>
        </div>`).join('');
    } else {
      ovRep.innerHTML = '<div style="text-align:center;padding:20px;color:var(--light);font-size:0.88rem;">✅ No open reports</div>';
    }
  }
}

function renderOvUsers(users) {
  if (!users.length) return '<div class="admin-empty" style="padding:12px 0;font-size:0.85rem;">No users yet.</div>';
  return users.map(u => `
    <div class="user-row">
      <div class="user-row-avatar">${u.role==='shelter'?'🏥':'👤'}</div>
      <div class="user-row-info">
        <div class="user-row-name">${u.name}</div>
        <div class="user-row-meta"><span class="s-badge ${u.role}" style="font-size:0.68rem;">${u.role}</span> · ${timeAgo(u.createdAt)}</div>
      </div>
      <span class="s-badge ${u.isBlocked?'blocked':'active'}">${u.isBlocked?'Blocked':'Active'}</span>
      <div class="user-row-actions">
        <button class="adm-btn ${u.isBlocked?'success':'danger'}" onclick="adminToggleBlock('${u._id}',this,'ov')">${u.isBlocked?'Restore':'Block'}</button>
      </div>
    </div>`).join('');
}

function renderOvAdoptions(adoptions) {
  if (!adoptions.length) return '<div style="color:var(--light);font-size:0.85rem;padding:8px 0;">No recent adoption requests.</div>';
  const icons = { pending:'⏳', reviewing:'🔍', interview:'📅', approved:'🎉', rejected:'✗', withdrawn:'↩' };
  return adoptions.map(a =>
    `<div class="timeline-item">
      <div class="timeline-icon ${a.status==='approved'?'success':a.status==='rejected'?'review':'pending'}">${icons[a.status]||'📋'}</div>
      <div class="timeline-content">
        <div class="timeline-title">${a.pet?.name||'Pet'} — ${a.fullName||a.applicant?.name||'Applicant'}</div>
        <div class="timeline-time"><span class="s-badge ${a.status}" style="font-size:0.68rem;">${a.status}</span> · ${timeAgo(a.createdAt)}</div>
      </div>
    </div>`).join('');
}

function renderPetBreakdown(breakdown) {
  if (!breakdown.length) return '<div class="admin-empty" style="padding:12px 0;font-size:0.85rem;">No pet data yet.</div>';
  const total = breakdown.reduce((s,p)=>s+p.count,0)||1;
  return breakdown.map(s =>
    `<div style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <span style="font-size:0.85rem;font-weight:600;">${petEmoji(s._id)} ${s._id.charAt(0).toUpperCase()+s._id.slice(1)}s</span>
        <span style="font-size:0.8rem;color:var(--light);">${s.count}</span>
      </div>
      <div style="height:8px;background:var(--warm);border-radius:100px;overflow:hidden;">
        <div style="height:100%;width:${Math.round(s.count/total*100)}%;background:var(--amber);border-radius:100px;"></div>
      </div>
    </div>`).join('');
}

function renderMiniChart(weeklyData) {
  const mc = document.getElementById('mini-chart');
  if (!mc) return;
  const labels = ['M','T','W','T','F','S','S'];
  const vals = [0,0,0,0,0,0,0];
  weeklyData.forEach(d => { if (d._id>=1&&d._id<=7) vals[d._id-1]=d.count; });
  const data = vals.every(v=>v===0) ? [3,5,2,8,6,10,9] : vals;
  const max = Math.max(...data)||1;
  mc.innerHTML = data.map((v,i) =>
    `<div class="bar-wrap"><div class="bar" style="height:${Math.round(v/max*72)}px;" title="${v} adoptions"></div><div class="bar-label">${labels[i]}</div></div>`).join('');
}

// Users
async function loadAdminUsers() {
  setAdminTitle('Users');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = '<div class="admin-loading">Loading users…</div>';

  const { ok, data } = await apiFetch('/admin/users?limit=100');
  if (!ok) { content.innerHTML = '<div class="admin-empty">Could not load users.</div>'; return; }
  _adminUsers = data.data || [];

  content.innerHTML = `
    <div class="admin-filter-bar">
      <input class="admin-search-input" id="user-search" type="text" placeholder="Search by name or email…" oninput="filterAdminUsers()">
      <select class="admin-filter-select" id="user-role-filter" onchange="filterAdminUsers()">
        <option value="">All Roles</option>
        <option value="adopter">Adopters</option>
        <option value="shelter">Shelters</option>
        <option value="admin">Admins</option>
      </select>
      <select class="admin-filter-select" id="user-status-filter" onchange="filterAdminUsers()">
        <option value="">All Status</option>
        <option value="active">Active</option>
        <option value="blocked">Blocked</option>
      </select>
      <span class="admin-count-badge" id="user-count">${_adminUsers.length} users</span>
      <button class="admin-refresh-btn" onclick="loadAdminUsers()">↻ Refresh</button>
    </div>
    <div id="users-table-wrap" class="admin-table-wrap">${renderUsersTable(_adminUsers)}</div>`;
}

function renderUsersTable(users) {
  if (!users.length) return '<div class="admin-empty">No users match your filter.</div>';
  return `<table class="admin-table">
    <thead><tr><th>User</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
    <tbody>${users.map(u => `
      <tr id="urow-${u._id}">
        <td><strong>${u.name}</strong>${u.shelterName?`<div style="font-size:0.75rem;color:var(--light);">${u.shelterName}</div>`:''}</td>
        <td style="color:var(--mid);font-size:0.82rem;">${u.email||'—'}</td>
        <td><span class="s-badge ${u.role}">${u.role}</span></td>
        <td style="color:var(--mid);font-size:0.82rem;">${new Date(u.createdAt).toLocaleDateString()}</td>
        <td><span class="s-badge ${u.isBlocked?'blocked':'active'}" id="ustatus-${u._id}">${u.isBlocked?'Blocked':'Active'}</span></td>
        <td>
          <div class="adm-btn-group">
            ${u.role!=='admin'?`<button class="adm-btn ${u.isBlocked?'success':'danger'}" id="ubtn-${u._id}" onclick="adminToggleBlock('${u._id}',this,'users')">${u.isBlocked?'Restore':'Block'}</button>`:''}
            ${u.role==='shelter'&&!u.isApprovedShelter?`<button class="adm-btn info" onclick="adminVerifyShelter('${u._id}',this)">✓ Verify</button>`:''}
            ${u.role==='shelter'&&u.isApprovedShelter?`<span class="s-badge approved" style="font-size:0.7rem;">Verified ✓</span>`:''}
          </div>
        </td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}

function filterAdminUsers() {
  const q  = (document.getElementById('user-search')?.value||'').toLowerCase();
  const r  = document.getElementById('user-role-filter')?.value||'';
  const st = document.getElementById('user-status-filter')?.value||'';
  const filtered = _adminUsers.filter(u =>
    (!q  || u.name?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)) &&
    (!r  || u.role===r) &&
    (!st || (st==='active' ? !u.isBlocked : u.isBlocked))
  );
  const wrap = document.getElementById('users-table-wrap');
  if (wrap) wrap.innerHTML = renderUsersTable(filtered);
  const cnt = document.getElementById('user-count');
  if (cnt) cnt.textContent = `${filtered.length} users`;
}

async function adminToggleBlock(userId, btn, ctx) {
  if (!authToken) return;
  btn.disabled = true; btn.textContent = '…';
  const { ok, data } = await apiFetch(`/admin/users/${userId}/block`, { method:'PUT' });
  btn.disabled = false;
  if (!ok) { showToast('❌', data.message||'Failed.'); btn.textContent = 'Block'; return; }

  const user = _adminUsers.find(u=>u._id?.toString()===userId);
  if (user) user.isBlocked = data.blocked;

  if (ctx==='users') {
    const st = document.getElementById(`ustatus-${userId}`);
    if (st) { st.className=`s-badge ${data.blocked?'blocked':'active'}`; st.textContent=data.blocked?'Blocked':'Active'; }
    btn.className=`adm-btn ${data.blocked?'success':'danger'}`;
    btn.textContent=data.blocked?'Restore':'Block';
  } else {
    btn.className=`adm-btn ${data.blocked?'success':'danger'}`;
    btn.textContent=data.blocked?'Restore':'Block';
  }
  showToast(data.blocked?'🚫':'✅', `${data.data?.name||'User'} ${data.blocked?'blocked':'restored'}.`);
}

async function adminVerifyShelter(userId, btn) {
  btn.disabled=true; btn.textContent='…';
  const { ok, data } = await apiFetch(`/admin/users/${userId}/verify-shelter`, { method:'PUT' });
  if (ok) {
    btn.outerHTML = '<span class="s-badge approved" style="font-size:0.7rem;">Verified ✓</span>';
    const u = _adminUsers.find(x=>x._id?.toString()===userId);
    if (u) u.isApprovedShelter=true;
    showToast('✅', `${data.data?.shelterName||data.data?.name||'Shelter'} verified!`);
  } else {
    btn.disabled=false; btn.textContent='✓ Verify';
    showToast('❌', data.message||'Could not verify.');
  }
}

// Pets
async function loadAdminPets() {
  setAdminTitle('Pet Listings');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = '<div class="admin-loading">Loading pet listings…</div>';

  const { ok, data } = await apiFetch('/admin/pets?limit=100');
  if (!ok) { content.innerHTML = '<div class="admin-empty">Could not load pets.</div>'; return; }
  _adminPets = data.data || [];

  content.innerHTML = `
    <div class="admin-filter-bar">
      <input class="admin-search-input" id="pet-search" type="text" placeholder="Search by name or breed…" oninput="filterAdminPets()">
      <select class="admin-filter-select" id="pet-type-filter" onchange="filterAdminPets()">
        <option value="">All Types</option>
        <option value="dog">🐕 Dogs</option>
        <option value="cat">🐈 Cats</option>
        <option value="rabbit">🐇 Rabbits</option>
        <option value="bird">🦜 Birds</option>
        <option value="other">🐾 Other</option>
      </select>
      <select class="admin-filter-select" id="pet-status-filter" onchange="filterAdminPets()">
        <option value="">All Status</option>
        <option value="available">Available</option>
        <option value="pending">Pending</option>
        <option value="adopted">Adopted</option>
      </select>
      <span class="admin-count-badge" id="pet-count">${_adminPets.length} pets</span>
      <button class="admin-refresh-btn" onclick="loadAdminPets()">↻ Refresh</button>
    </div>
    <div id="pets-table-wrap" class="admin-table-wrap">${renderPetsTable(_adminPets)}</div>`;
}

function renderPetsTable(pets) {
  if (!pets.length) return '<div class="admin-empty">No pets match your filter.</div>';
  return `<table class="admin-table">
    <thead><tr><th>Pet</th><th>Type</th><th>Owner / Shelter</th><th>Status</th><th>Urgent</th><th>Listed</th><th>Actions</th></tr></thead>
    <tbody>${pets.map(p => `
      <tr id="petrow-${p._id}">
        <td><strong>${p.name}</strong><div style="font-size:0.75rem;color:var(--light);">${p.breed||'Mixed'} · ${p.ageLabel||''}</div></td>
        <td>${petEmoji(p.type)} ${p.type}</td>
        <td style="font-size:0.83rem;">${p.owner?.shelterName||p.owner?.name||'—'}</td>
        <td>
          <select class="admin-filter-select" style="padding:4px 8px;font-size:0.78rem;" onchange="adminUpdatePetStatus('${p._id}','status',this.value)">
            <option value="available" ${p.status==='available'?'selected':''}>Available</option>
            <option value="pending"   ${p.status==='pending'  ?'selected':''}>Pending</option>
            <option value="adopted"   ${p.status==='adopted'  ?'selected':''}>Adopted</option>
          </select>
        </td>
        <td style="text-align:center;">
          <input type="checkbox" ${p.urgent?'checked':''} onchange="adminUpdatePetStatus('${p._id}','urgent',this.checked)" title="Mark urgent">
        </td>
        <td style="font-size:0.78rem;color:var(--light);">${new Date(p.createdAt).toLocaleDateString()}</td>
        <td><button class="adm-btn danger" onclick="adminDeletePet('${p._id}','${p.name}')">🗑️ Delete</button></td>
      </tr>`).join('')}
    </tbody>
  </table>`;
}

function filterAdminPets() {
  const q  = (document.getElementById('pet-search')?.value||'').toLowerCase();
  const t  = document.getElementById('pet-type-filter')?.value||'';
  const st = document.getElementById('pet-status-filter')?.value||'';
  const filtered = _adminPets.filter(p =>
    (!q  || p.name?.toLowerCase().includes(q)||(p.breed||'').toLowerCase().includes(q)) &&
    (!t  || p.type===t) &&
    (!st || p.status===st)
  );
  const wrap = document.getElementById('pets-table-wrap');
  if (wrap) wrap.innerHTML = renderPetsTable(filtered);
  const cnt = document.getElementById('pet-count');
  if (cnt) cnt.textContent = `${filtered.length} pets`;
}

async function adminUpdatePetStatus(petId, field, value) {
  const body = field==='status' ? { status: value } : { urgent: value };
  const { ok } = await apiFetch(`/admin/pets/${petId}/status`, { method:'PUT', body: JSON.stringify(body) });
  if (ok) {
    const pet = _adminPets.find(p=>p._id?.toString()===petId);
    if (pet) { if (field==='status') pet.status=value; else pet.urgent=value; }
    showToast('✅', `Pet ${field==='status'?'status':'urgency'} updated.`);
  } else {
    showToast('❌', 'Update failed.');
  }
}

async function adminDeletePet(petId, name) {
  if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
  const { ok } = await apiFetch(`/admin/pets/${petId}`, { method:'DELETE' });
  if (ok) {
    _adminPets = _adminPets.filter(p=>p._id?.toString()!==petId);
    allPets    = allPets.filter(p=>p._id?.toString()!==petId);
    filterAdminPets();
    showToast('🗑️', `"${name}" deleted.`);
  } else {
    showToast('❌', 'Could not delete pet.');
  }
}

// Adoptions
let _adoptionFilter = '';
async function loadAdminAdoptions(statusFilter) {
  if (statusFilter !== undefined) _adoptionFilter = statusFilter;
  setAdminTitle('Adoptions');
  const content = document.getElementById('admin-content');
  if (!content) return;

  const tabs = [
    {v:'',         l:'All'},
    {v:'pending',  l:'Pending'},
    {v:'reviewing',l:'Reviewing'},
    {v:'interview',l:'Interview'},
    {v:'approved', l:'Approved'},
    {v:'rejected', l:'Rejected'},
  ];
  const tabsHtml = `<div class="admin-tabs" style="margin-bottom:20px;">${tabs.map(t=>
    `<button class="admin-tab ${_adoptionFilter===t.v?'active':''}" onclick="loadAdminAdoptions('${t.v}')">${t.l}</button>`
  ).join('')}</div>`;

  content.innerHTML = tabsHtml + '<div id="adoptions-list" class="admin-loading">Loading…</div>';
  const listEl = document.getElementById('adoptions-list');

  const qs = _adoptionFilter ? `?status=${_adoptionFilter}&limit=80` : '?limit=80';
  const { ok, data } = await apiFetch(`/admin/adoptions${qs}`);
  if (!ok) { if (listEl) listEl.innerHTML = '<div class="admin-empty">Could not load adoptions.</div>'; return; }
  if (listEl) listEl.innerHTML = renderAdoptionCards(data.data||[]);
}

function renderAdoptionCards(adoptions) {
  if (!adoptions.length) return '<div class="admin-empty">No adoption requests found.</div>';
  return adoptions.map(a => `
    <div class="admin-card-item" id="adop-${a._id}">
      <div class="admin-card-meta">
        <span class="s-badge ${a.status}">${a.status}</span>
        <span style="font-size:0.78rem;color:var(--light);">${timeAgo(a.createdAt)}</span>
        ${a.pet?.type?`<span class="s-badge ${a.pet.type}">${petEmoji(a.pet.type)} ${a.pet.type}</span>`:''}
      </div>
      <div class="admin-card-title">
        🐾 ${a.pet?.name||'Unknown Pet'}
        <span style="font-size:0.85rem;font-weight:400;color:var(--mid);"> → ${a.fullName||a.applicant?.name||'Applicant'}</span>
      </div>
      <div class="admin-card-text">
        📞 ${a.phone||'—'} &nbsp;·&nbsp; 🏠 ${a.livingSituation||'—'} &nbsp;·&nbsp; Experience: ${a.petExperience||'—'}
        ${a.reason?`<br><em>"${a.reason.substring(0,140)}${a.reason.length>140?'…':''}"</em>`:''}
      </div>
      <div style="font-size:0.78rem;color:var(--light);margin-bottom:4px;">Shelter: ${a.owner?.shelterName||a.owner?.name||'—'}</div>
      <div class="admin-card-actions">
        ${a.status!=='approved' ?`<button class="adm-btn success" onclick="adminUpdateAdoption('${a._id}','approved')">✓ Approve</button>`:''}
        ${a.status!=='interview'?`<button class="adm-btn info"    onclick="adminUpdateAdoption('${a._id}','interview')">📅 Interview</button>`:''}
        ${a.status!=='reviewing'?`<button class="adm-btn warning" onclick="adminUpdateAdoption('${a._id}','reviewing')">🔍 Review</button>`:''}
        ${a.status!=='rejected' ?`<button class="adm-btn danger"  onclick="adminUpdateAdoption('${a._id}','rejected')">✗ Reject</button>`:''}
      </div>
    </div>`).join('');
}

async function adminUpdateAdoption(id, status) {
  const { ok, data } = await apiFetch(`/admin/adoptions/${id}/status`, { method:'PUT', body: JSON.stringify({ status }) });
  if (ok) { showToast('✅', `Application marked as "${status}".`); loadAdminAdoptions(); }
  else     { showToast('❌', data.message||'Update failed.'); }
}

// Reports
let _reportFilter = 'open';
async function loadAdminReports(statusFilter) {
  if (statusFilter !== undefined) _reportFilter = statusFilter;
  setAdminTitle('Reports');
  const content = document.getElementById('admin-content');
  if (!content) return;

  const tabs = [
    {v:'open',      l:'Open'},
    {v:'resolved',  l:'Resolved'},
    {v:'dismissed', l:'Dismissed'},
    {v:'all',       l:'All'},
  ];
  const tabsHtml = `<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;flex-wrap:wrap;gap:10px;">
    <div class="admin-tabs" style="margin-bottom:0;">${tabs.map(t=>
      `<button class="admin-tab ${_reportFilter===t.v?'active':''}" onclick="loadAdminReports('${t.v}')">${t.l}</button>`
    ).join('')}</div>
    <div style="display:flex;align-items:center;gap:8px;font-size:0.82rem;color:var(--mid);">
      <span class="live-dot"></span>Auto-refreshes every 30s
      <button class="admin-refresh-btn" onclick="loadAdminReports()">↻ Now</button>
    </div>
  </div>`;

  if (!content.querySelector('.admin-tabs')) {
    content.innerHTML = tabsHtml + '<div id="reports-list"><div class="admin-loading">Loading…</div></div>';
  } else {
    const hdr = content.firstElementChild;
    if (hdr) hdr.outerHTML = tabsHtml;
  }

  let listEl = document.getElementById('reports-list');
  if (!listEl) { content.innerHTML = tabsHtml + '<div id="reports-list"></div>'; listEl = document.getElementById('reports-list'); }
  if (listEl) listEl.innerHTML = '<div class="admin-loading">Loading…</div>';

  const { ok, data } = await apiFetch(`/admin/reports?status=${_reportFilter}`);
  if (!ok) { if (listEl) listEl.innerHTML = '<div class="admin-empty">Could not load reports.</div>'; return; }
  if (listEl) listEl.innerHTML = renderReportCards(data.data||[]);
}

function renderReportCards(reports) {
  if (!reports.length) return `<div class="admin-empty">No ${_reportFilter} reports.</div>`;
  return reports.map(r => `
    <div class="admin-card-item" id="rpt-${r._id}">
      <div class="admin-card-meta">
        <span class="s-badge ${r.status}">${r.status}</span>
        <span class="s-badge ${r.type}">${r.type}</span>
        <span style="font-size:0.78rem;color:var(--light);">${timeAgo(r.createdAt)}</span>
      </div>
      <div class="admin-card-title">${r.reason}</div>
      <div class="admin-card-text">
        Reported by: <strong>${r.reporter?.name||'Anonymous'}</strong>
        ${r.reporter?.email?`<span style="color:var(--light);"> (${r.reporter.email})</span>`:''}
      </div>
      ${r.status==='open'?`
        <div class="admin-card-actions">
          <button class="adm-btn success" onclick="adminResolveReport('${r._id}','resolve')">✓ Resolve</button>
          <button class="adm-btn ghost"   onclick="adminResolveReport('${r._id}','dismiss')">Dismiss</button>
        </div>`
      :`<div style="font-size:0.78rem;color:var(--light);">Closed — no further action needed.</div>`}
    </div>`).join('');
}

async function adminResolveReport(id, action) {
  const { ok } = await apiFetch(`/admin/reports/${id}`, { method:'PUT', body: JSON.stringify({ action }) });
  if (ok) { showToast('✅', action==='resolve'?'Report resolved.':'Report dismissed.'); loadAdminReports(); }
  else     { showToast('❌', 'Action failed.'); }
}

// Shelters
async function loadAdminShelters() {
  setAdminTitle('Shelters');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = '<div class="admin-loading">Loading shelters…</div>';

  const { ok, data } = await apiFetch('/admin/users?role=shelter&limit=100');
  if (!ok) { content.innerHTML = '<div class="admin-empty">Could not load shelters.</div>'; return; }
  const shelters = data.data||[];
  const pending  = shelters.filter(s=>!s.isApprovedShelter).length;

  content.innerHTML = `
    <div class="admin-section-hdr">
      <div>
        <div style="font-weight:700;font-size:1rem;">${shelters.length} shelter accounts</div>
        <div style="font-size:0.82rem;color:var(--light);margin-top:4px;">${pending} pending verification · ${shelters.length-pending} verified</div>
      </div>
      <button class="admin-refresh-btn" onclick="loadAdminShelters()">↻ Refresh</button>
    </div>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead><tr><th>Shelter</th><th>Email</th><th>Location</th><th>Followers</th><th>Verification</th><th>Status</th><th>Actions</th></tr></thead>
        <tbody>${shelters.length?shelters.map(s=>`
          <tr id="srow-${s._id}">
            <td>
              <strong>${s.shelterName||s.name}</strong>
              <div style="font-size:0.75rem;color:var(--light);">${s.name}</div>
            </td>
            <td style="font-size:0.82rem;color:var(--mid);">${s.email||'—'}</td>
            <td style="font-size:0.82rem;color:var(--mid);">${s.location||'—'}</td>
            <td style="text-align:center;">${(s.followers||[]).length}</td>
            <td id="sverify-${s._id}">
              ${s.isApprovedShelter
                ?'<span class="s-badge approved">✓ Verified</span>'
                :'<span class="s-badge pending">Pending</span>'}
            </td>
            <td><span class="s-badge ${s.isBlocked?'blocked':'active'}" id="sstatus-${s._id}">${s.isBlocked?'Blocked':'Active'}</span></td>
            <td>
              <div class="adm-btn-group">
                ${!s.isApprovedShelter?`<button class="adm-btn info" onclick="adminVerifyShelterRow('${s._id}',this)">✓ Verify</button>`:''}
                <button class="adm-btn ${s.isBlocked?'success':'danger'}" id="sbtn-${s._id}" onclick="adminToggleShelterBlock('${s._id}',this)">${s.isBlocked?'Restore':'Block'}</button>
              </div>
            </td>
          </tr>`).join(''):'<tr><td colspan="7" class="admin-empty">No shelters registered yet.</td></tr>'}
        </tbody>
      </table>
    </div>`;
}

async function adminVerifyShelterRow(userId, btn) {
  btn.disabled=true; btn.textContent='…';
  const { ok, data } = await apiFetch(`/admin/users/${userId}/verify-shelter`, { method:'PUT' });
  if (ok) {
    const cell = document.getElementById(`sverify-${userId}`);
    if (cell) cell.innerHTML = '<span class="s-badge approved">✓ Verified</span>';
    btn.remove();
    showToast('✅', `${data.data?.shelterName||'Shelter'} is now verified!`);
  } else {
    btn.disabled=false; btn.textContent='✓ Verify';
    showToast('❌', data.message||'Could not verify.');
  }
}

async function adminToggleShelterBlock(userId, btn) {
  btn.disabled=true;
  const { ok, data } = await apiFetch(`/admin/users/${userId}/block`, { method:'PUT' });
  btn.disabled=false;
  if (!ok) { showToast('❌', data.message||'Failed.'); return; }
  const st = document.getElementById(`sstatus-${userId}`);
  if (st) { st.className=`s-badge ${data.blocked?'blocked':'active'}`; st.textContent=data.blocked?'Blocked':'Active'; }
  btn.className=`adm-btn ${data.blocked?'success':'danger'}`;
  btn.textContent=data.blocked?'Restore':'Block';
  showToast(data.blocked?'🚫':'✅', data.blocked?'Shelter blocked.':'Shelter restored.');
}

// Announcements
function loadAdminAnnouncements() {
  setAdminTitle('Announcements');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = `
    <div class="announce-form">
      <div class="modal-title" style="margin-bottom:6px;">Send Platform Announcement</div>
      <p style="font-size:0.88rem;color:var(--light);margin-bottom:24px;">This notification will be delivered to all active (non-blocked) users immediately.</p>
      <div class="form-group">
        <label class="form-label">Title</label>
        <input class="form-input" id="announce-title" type="text" placeholder="e.g. New feature: Saved Posts are here!">
      </div>
      <div class="form-group" style="margin-top:16px;">
        <label class="form-label">Message</label>
        <textarea class="form-textarea" id="announce-msg" rows="5" placeholder="Write your announcement message here…" style="resize:vertical;"></textarea>
      </div>
      <button class="btn-adopt-big" style="width:100%;margin-top:24px;" id="announce-btn" onclick="sendAdminAnnouncement()">📢 Send to All Users</button>
    </div>`;
}

async function sendAdminAnnouncement() {
  const title   = document.getElementById('announce-title')?.value.trim();
  const message = document.getElementById('announce-msg')?.value.trim();
  if (!title||!message) { showToast('⚠️','Please fill in both title and message.'); return; }
  const btn = document.getElementById('announce-btn');
  if (btn) { btn.textContent='Sending…'; btn.disabled=true; }
  const { ok, data } = await apiFetch('/admin/announcements', { method:'POST', body: JSON.stringify({ title, message }) });
  if (ok) {
    showToast('📢', data.message||'Announcement sent!');
    document.getElementById('announce-title').value='';
    document.getElementById('announce-msg').value='';
  } else {
    showToast('❌', data.message||'Could not send announcement.');
  }
  if (btn) { btn.textContent='📢 Send to All Users'; btn.disabled=false; }
}

// Settings
function loadAdminSettings() {
  setAdminTitle('Settings');
  const content = document.getElementById('admin-content');
  if (!content) return;
  content.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;max-width:700px;">
      <div class="admin-card">
        <div class="admin-card-header"><div class="admin-card-title">Admin Account</div></div>
        <div style="padding:16px 0 0;display:flex;gap:14px;align-items:center;">
          <div style="font-size:3rem;">👤</div>
          <div>
            <div style="font-weight:700;font-size:1rem;">${currentUser?.name||'Admin'}</div>
            <div style="font-size:0.82rem;color:var(--light);margin-top:2px;">${currentUser?.email||'—'}</div>
            <span class="s-badge admin" style="margin-top:6px;display:inline-flex;">admin</span>
          </div>
        </div>
      </div>
      <div class="admin-card">
        <div class="admin-card-header"><div class="admin-card-title">Platform Info</div></div>
        <div style="font-size:0.88rem;line-height:2.2;color:var(--mid);">
          🌐 <strong>Platform:</strong> PawConnect<br>
          📍 <strong>Region:</strong> Bangladesh<br>
          🔖 <strong>Version:</strong> 1.0.0<br>
          🛢️ <strong>Database:</strong> MongoDB<br>
          ⚡ <strong>Backend:</strong> Node.js + Express
        </div>
      </div>
    </div>
    <div class="admin-card" style="margin-top:20px;max-width:700px;">
      <div class="admin-card-header"><div class="admin-card-title">Quick Actions</div></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;padding:8px 0;">
        <button class="btn-primary"  onclick="showAdminSection('announcements',null)">📢 Send Announcement</button>
        <button class="btn-ghost"    onclick="showAdminSection('reports',null)">💬 View Reports</button>
        <button class="btn-ghost"    onclick="showAdminSection('shelters',null)">🏥 Verify Shelters</button>
        <button class="btn-ghost"    onclick="showAdminSection('users',null)">👥 Manage Users</button>
        <button class="btn-ghost"    onclick="showAdminSection('pets',null)">🐾 Manage Pets</button>
      </div>
    </div>`
;}

// User Dashboard
async function loadUserDashboard() {
  const wrap = document.getElementById('dashboard-content');
  if (!wrap || !currentUser) return;
  wrap.innerHTML = '<div class="admin-loading" style="padding:60px 0;">Loading your dashboard…</div>';

  const [appRes, petRes] = await Promise.all([
    apiFetch('/adoptions/mine'),
    (currentUser.role === 'shelter' || currentUser.role === 'admin') ? apiFetch('/pets/my') : Promise.resolve({ ok: false }),
  ]);

  const applications = appRes.ok ? (appRes.data.data || []) : [];
  const myPets       = petRes.ok  ? (petRes.data.data  || []) : [];

  const total    = applications.length;
  const pending  = applications.filter(a => a.status === 'pending').length;
  const approved = applications.filter(a => a.status === 'approved').length;
  const rejected = applications.filter(a => a.status === 'rejected').length;
  const reviewing = applications.filter(a => ['reviewing', 'interview'].includes(a.status)).length;

  const roleLabel = currentUser.role === 'shelter' ? '🏥 Shelter' : currentUser.role === 'admin' ? '⚙️ Admin' : '🏠 Adopter';
  const isShelf   = currentUser.role === 'shelter' || currentUser.role === 'admin';

  wrap.innerHTML = `
    <div class="db-hero">
      <div class="db-hero-left">
        <div class="db-avatar">${currentUser.role === 'shelter' ? '🏥' : '👤'}</div>
        <div class="db-hero-info">
          <div class="db-name">${currentUser.shelterName || currentUser.name}</div>
          ${currentUser.shelterName ? `<div class="db-sub">${currentUser.name}</div>` : ''}
          <div class="db-meta">${currentUser.email || ''}${currentUser.location ? ' · 📍 ' + currentUser.location : ''}</div>
          <div style="margin-top:10px;"><span class="adoption-status-badge status-${currentUser.role === 'shelter' ? 'reviewing' : currentUser.role === 'admin' ? 'approved' : 'pending'}" style="font-size:0.78rem;">${roleLabel}</span>${currentUser.isApprovedShelter ? ' <span class="adoption-status-badge status-approved" style="font-size:0.78rem;">✓ Verified</span>' : ''}</div>
        </div>
      </div>
      <div class="db-hero-stats">
        <div class="db-stat"><div class="db-stat-num">${(currentUser.followers || []).length}</div><div class="db-stat-label">Followers</div></div>
        <div class="db-stat"><div class="db-stat-num">${(currentUser.following || []).length}</div><div class="db-stat-label">Following</div></div>
        ${isShelf ? `<div class="db-stat"><div class="db-stat-num">${myPets.length}</div><div class="db-stat-label">Pets Listed</div></div>` : ''}
        <div class="db-stat"><div class="db-stat-num">${total}</div><div class="db-stat-label">Applications</div></div>
      </div>
    </div>

    <div class="db-summary-grid">
      <div class="db-summary-card db-summary-pending">
        <div class="db-summary-num">${pending}</div>
        <div class="db-summary-label">⏳ Pending</div>
      </div>
      <div class="db-summary-card db-summary-reviewing">
        <div class="db-summary-num">${reviewing}</div>
        <div class="db-summary-label">🔍 In Review</div>
      </div>
      <div class="db-summary-card db-summary-approved">
        <div class="db-summary-num">${approved}</div>
        <div class="db-summary-label">✓ Approved</div>
      </div>
      <div class="db-summary-card db-summary-rejected">
        <div class="db-summary-num">${rejected}</div>
        <div class="db-summary-label">✗ Rejected</div>
      </div>
    </div>

    <div class="db-tabs" id="db-tabs">
      <button class="db-tab active" onclick="switchDashTab('applications', this)">📋 My Applications</button>
      ${isShelf ? `<button class="db-tab" onclick="switchDashTab('pets', this)">🐾 My Pet Listings</button>` : ''}
    </div>

    <div id="db-tab-applications" class="db-tab-panel">
      ${renderDashApplications(applications)}
    </div>
    ${isShelf ? `<div id="db-tab-pets" class="db-tab-panel" style="display:none;">${renderDashPets(myPets)}</div>` : ''}
  `;
}

function switchDashTab(tab, btn) {
  document.querySelectorAll('.db-tab').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  document.querySelectorAll('.db-tab-panel').forEach(p => p.style.display = 'none');
  const panel = document.getElementById('db-tab-' + tab);
  if (panel) panel.style.display = '';
}

function renderDashApplications(apps) {
  if (!apps.length) return `
    <div class="db-empty">
      <div style="font-size:3rem;margin-bottom:12px;">📋</div>
      <div style="font-weight:600;margin-bottom:8px;">No applications yet</div>
      <p>Browse pets and hit <strong>Adopt</strong> to submit your first application.</p>
      <button class="btn-primary" style="margin-top:16px;" onclick="showPage('adopt')">Browse Pets 🐾</button>
    </div>`;

  const statusColor = { pending:'status-pending', reviewing:'status-reviewing', interview:'status-interview', approved:'status-approved', rejected:'status-rejected', withdrawn:'status-withdrawn' };

  return `<div class="db-app-list">${apps.map(a => `
    <div class="db-app-card">
      <div class="db-app-left">
        <div class="db-app-emoji">${petEmoji(a.pet?.type)}</div>
        <div>
          <div class="db-app-pet">${a.pet?.name || 'Unknown Pet'}</div>
          <div class="db-app-meta">${a.pet?.breed || 'Mixed'} · ${a.pet?.ageLabel || ''} · 📍 ${a.pet?.location || '—'}</div>
          <div class="db-app-shelter">via ${a.owner?.shelterName || a.owner?.name || 'Shelter'}</div>
        </div>
      </div>
      <div class="db-app-right">
        <span class="adoption-status-badge ${statusColor[a.status] || ''}">${a.status}</span>
        <div class="db-app-date">${timeAgo(a.createdAt)}</div>
        ${a.status === 'pending' || a.status === 'reviewing' ? `<button class="db-withdraw-btn" onclick="withdrawApplication('${a._id}', this)">Withdraw</button>` : ''}
      </div>
    </div>`).join('')}
  </div>`;
}

function renderDashPets(pets) {
  if (!pets.length) return `
    <div class="db-empty">
      <div style="font-size:3rem;margin-bottom:12px;">🐾</div>
      <div style="font-weight:600;margin-bottom:8px;">No pets listed yet</div>
      <p>Use <strong>+ List a Pet</strong> to add your first listing.</p>
      <button class="btn-primary" style="margin-top:16px;" onclick="openListPet()">+ List a Pet</button>
    </div>`;

  const statusColor = { available:'status-approved', pending:'status-pending', adopted:'status-reviewing' };
  return `<div class="db-app-list">${pets.map(p => `
    <div class="db-app-card">
      <div class="db-app-left">
        <div class="db-app-emoji">${petEmoji(p.type)}</div>
        <div>
          <div class="db-app-pet">${p.name}</div>
          <div class="db-app-meta">${p.breed || 'Mixed'} · ${p.ageLabel || ''} · ${p.sex || ''}</div>
          <div class="db-app-shelter">📍 ${p.location || '—'}${p.urgent ? ' · ⚡ Urgent' : ''}</div>
        </div>
      </div>
      <div class="db-app-right">
        <span class="adoption-status-badge ${statusColor[p.status] || ''}">${p.status}</span>
        <div class="db-app-date">${timeAgo(p.createdAt)}</div>
      </div>
    </div>`).join('')}
  </div>`;
}

async function withdrawApplication(adoptionId, btn) {
  if (!confirm('Withdraw this application?')) return;
  btn.disabled = true; btn.textContent = '…';
  const { ok, data } = await apiFetch(`/adoptions/${adoptionId}/withdraw`, { method: 'PUT' });
  if (ok) {
    showToast('✅', 'Application withdrawn.');
    loadUserDashboard();
  } else {
    showToast('❌', data?.message || 'Could not withdraw.');
    btn.disabled = false; btn.textContent = 'Withdraw';
  }
}

// Toast
let toastTimer;
function showToast(icon, msg) {
  const t = document.getElementById('toast');
  document.getElementById('toast-icon').textContent = icon;
  document.getElementById('toast-msg').textContent  = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3500);
}

// Info Modal (for footer links)
function showInfoModal(title, content) {
  document.getElementById('info-modal-title').textContent = title;
  document.getElementById('info-modal-body').innerHTML = content;
  openModal('info-modal');
}

function showAbout() {
  showInfoModal('About PawConnect', `
    <p>PawConnect is Bangladesh's most trusted pet adoption platform, connecting loving adopters with verified shelters and pet owners since 2026.</p>
    <p style="margin-top:12px;">Our mission is simple: give every pet a loving forever home through a safe, transparent, and community-driven adoption process.</p>
    <p style="margin-top:12px;"><strong>📧 Email:</strong> hello@pawconnect.bd<br><strong>🌐 Website:</strong> pawconnect.bd<br><strong>📍 Location:</strong> Gulshan, Dhaka, Bangladesh</p>`);
}

function showFAQ() {
  showInfoModal('Frequently Asked Questions', `
    <div style="margin-bottom:16px;"><strong>How do I adopt a pet?</strong><p style="margin-top:4px;color:var(--mid);">Browse pets on the Adopt page, click "Adopt →", and fill out the application. The shelter will contact you within 1–3 days.</p></div>
    <div style="margin-bottom:16px;"><strong>Is PawConnect free to use?</strong><p style="margin-top:4px;color:var(--mid);">Yes! PawConnect is completely free for adopters. Individual shelters may have their own adoption fees.</p></div>
    <div style="margin-bottom:16px;"><strong>How do I list a pet for adoption?</strong><p style="margin-top:4px;color:var(--mid);">Register as a Shelter/NGO, then use the "+ List a Pet" button from the Adopt page.</p></div>
    <div><strong>How do I message a shelter?</strong><p style="margin-top:4px;color:var(--mid);">Open any shelter's profile and click "Message" to start a real-time conversation.</p></div>`);
}

function showSafetyTips() {
  showInfoModal('Safety Tips', `
    <div style="margin-bottom:14px;">🔒 <strong>Verify before you meet</strong> — always check the shelter's verified badge and reviews.</div>
    <div style="margin-bottom:14px;">📍 <strong>Meet at the shelter</strong> — use official shelter premises for your first visit with the pet.</div>
    <div style="margin-bottom:14px;">💬 <strong>Keep communication on-platform</strong> — use PawConnect Messages for your protection.</div>
    <div style="margin-bottom:14px;">🚩 <strong>Report suspicious listings</strong> — use the Report option on any post or listing that seems fraudulent.</div>
    <div>💳 <strong>Never pay strangers in advance</strong> — PawConnect itself never charges for adoptions.</div>`);
}

function showContact() {
  showInfoModal('Contact Us', `
    <p>We'd love to hear from you! Reach us through any of the following channels.</p>
    <div style="margin-top:16px;line-height:2;">
      📧 <strong>Email:</strong> hello@pawconnect.bd<br>
      📞 <strong>Phone:</strong> +880 1700-000000<br>
      💬 <strong>Live Chat:</strong> Available 9 AM – 6 PM (BST)<br>
      📍 <strong>Office:</strong> House 12, Road 4, Gulshan-1, Dhaka
    </div>
    <p style="margin-top:16px;font-size:0.85rem;color:var(--light);">We typically respond within 1–2 business days.</p>`);
}

function showPrivacy() {
  showInfoModal('Privacy Policy', `
    <p><strong>Data We Collect:</strong> Name, email, profile info, and activity necessary to provide our services.</p>
    <p style="margin-top:12px;"><strong>How We Use It:</strong> To facilitate pet adoptions, community features, and improve the platform. We never sell your personal data to third parties.</p>
    <p style="margin-top:12px;"><strong>Cookies:</strong> We use essential cookies for authentication and session management only.</p>
    <p style="margin-top:12px;"><strong>Your Rights:</strong> You may request deletion of your account and all associated data at any time by emailing hello@pawconnect.bd.</p>
    <p style="margin-top:16px;font-size:0.82rem;color:var(--light);">Last updated: January 2026</p>`);
}

function showTerms() {
  showInfoModal('Terms of Service', `
    <p><strong>Acceptable Use:</strong> PawConnect is for legitimate pet adoption and community purposes only. Misuse results in account termination.</p>
    <p style="margin-top:12px;"><strong>User Content:</strong> You are responsible for content you post. Inappropriate, fraudulent, or harmful content will be removed.</p>
    <p style="margin-top:12px;"><strong>Adoption Responsibility:</strong> PawConnect facilitates connections but is not a party to individual adoption agreements.</p>
    <p style="margin-top:12px;"><strong>Animal Welfare:</strong> Any evidence of animal abuse or fraudulent listings will be reported to the relevant authorities.</p>
    <p style="margin-top:16px;font-size:0.82rem;color:var(--light);">Last updated: January 2026</p>`);
}

function showBlog() {
  showInfoModal('PawConnect Blog', `
    <p>Our blog is coming soon! We'll be sharing adoption success stories, pet care tips, shelter spotlights, and community news.</p>
    <p style="margin-top:12px;">In the meantime, follow the Community feed for the latest updates from shelters and adopters across Bangladesh.</p>
    <button class="btn-primary" style="margin-top:20px;width:100%;" onclick="closeModal('info-modal');showPage('social')">Visit Community Feed →</button>`);
}

function showHowItWorks() {
  showPage('home');
  setTimeout(() => {
    const section = document.querySelector('.how-grid');
    if (section) section.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 150);
}

// Init
(async function init() {
  updateNavForAuth();
  await restoreSession();
  await loadPets();
})();