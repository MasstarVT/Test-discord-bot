let token = null;
const API_URL = window.location.origin;

// Elements
const loginScreen = document.getElementById('login-screen');
const dashboardScreen = document.getElementById('dashboard-screen');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const logoutBtn = document.getElementById('logout-btn');

// Login
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const password = document.getElementById('password').value;

    try {
        const res = await fetch(`${API_URL}/api/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ password })
        });

        const data = await res.json();

        if (data.token) {
            token = data.token;
            localStorage.setItem('authToken', token);
            showDashboard();
        } else {
            loginError.textContent = 'Invalid password';
        }
    } catch (error) {
        loginError.textContent = 'Login failed';
    }
});

// Logout
logoutBtn.addEventListener('click', async () => {
    await fetch(`${API_URL}/api/logout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
    });
    
    token = null;
    localStorage.removeItem('authToken');
    showLogin();
});

// Show screens
function showLogin() {
    loginScreen.classList.add('active');
    dashboardScreen.classList.remove('active');
}

function showDashboard() {
    loginScreen.classList.remove('active');
    dashboardScreen.classList.add('active');
    loadDashboard();
}

// Load dashboard data
async function loadDashboard() {
    try {
        const res = await fetch(`${API_URL}/api/status`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (!res.ok) {
            showLogin();
            return;
        }

        const data = await res.json();

        // Update bot info
        document.getElementById('bot-name').textContent = data.botUser.tag;

        // Update stats
        document.getElementById('stat-guilds').textContent = data.stats.guilds;
        document.getElementById('stat-users').textContent = data.stats.users.toLocaleString();
        
        const uptime = Math.floor(data.stats.uptime);
        const hours = Math.floor(uptime / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        document.getElementById('stat-uptime').textContent = `${hours}h ${minutes}m`;
        
        const memoryMB = Math.round(data.stats.memory.heapUsed / 1024 / 1024);
        document.getElementById('stat-memory').textContent = `${memoryMB} MB`;

        // Load servers
        loadServers(data.guilds);
        loadActiveChannels();
        loadServerWideSettings();
        loadLinkedChannels();
        
        // Store guilds for link creation
        window.availableGuilds = data.guilds;
    } catch (error) {
        console.error('Failed to load dashboard:', error);
    }
}

// Load servers list
function loadServers(guilds) {
    const container = document.getElementById('servers-list');
    container.innerHTML = '';

    guilds.forEach(guild => {
        const card = document.createElement('div');
        card.className = 'server-card';
        card.innerHTML = `
            <h3>${guild.name}</h3>
            <p>👥 ${guild.memberCount.toLocaleString()} members</p>
            <p style="color: #667eea; margin-top: 10px;">Click to manage channels</p>
        `;
        card.onclick = () => openServerModal(guild);
        container.appendChild(card);
    });
}

// Load active channels
async function loadActiveChannels() {
    try {
        const res = await fetch(`${API_URL}/api/autotranslate/channels`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const channels = await res.json();
        const container = document.getElementById('active-channels-list');
        container.innerHTML = '';

        if (channels.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666;">No active auto-translate channels</p>';
            return;
        }

        channels.forEach(channel => {
            const item = document.createElement('div');
            item.className = 'channel-item';
            item.innerHTML = `
                <div class="channel-info">
                    <h4>${channel.channelName}</h4>
                    <div class="channel-languages">
                        ${channel.languages.map(lang => `<span class="language-badge">${lang}</span>`).join('')}
                    </div>
                </div>
                <button class="btn-secondary btn-danger" onclick="disableChannel('${channel.channelId}')">Disable</button>
            `;
            container.appendChild(item);
        });
    } catch (error) {
        console.error('Failed to load channels:', error);
    }
}

// Load server-wide settings
async function loadServerWideSettings() {
    try {
        const res = await fetch(`${API_URL}/api/autotranslate/servers`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const servers = await res.json();
        const container = document.getElementById('server-wide-list');
        container.innerHTML = '';

        if (servers.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666;">No server-wide auto-translate configured</p>';
            return;
        }

        servers.forEach(server => {
            const item = document.createElement('div');
            item.className = 'channel-item';
            item.innerHTML = `
                <div class="channel-info">
                    <h4>🌍 ${server.guildName}</h4>
                    <div class="channel-languages">
                        ${server.languages.map(lang => `<span class="language-badge">${lang}</span>`).join('')}
                    </div>
                </div>
                <button class="btn-secondary btn-danger" onclick="disableServer('${server.guildId}')">Disable</button>
            `;
            container.appendChild(item);
        });
    } catch (error) {
        console.error('Failed to load server-wide settings:', error);
    }
}

// Disable channel
window.disableChannel = async function(channelId) {
    if (!confirm('Disable auto-translate for this channel?')) return;

    try {
        await fetch(`${API_URL}/api/autotranslate/channel`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ channelId, enable: false })
        });

        loadActiveChannels();
    } catch (error) {
        alert('Failed to disable channel');
    }
};

// Disable server
window.disableServer = async function(guildId) {
    if (!confirm('Disable server-wide auto-translate?')) return;

    try {
        await fetch(`${API_URL}/api/autotranslate/server`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ guildId, enable: false })
        });

        loadServerWideSettings();
    } catch (error) {
        alert('Failed to disable server');
    }
};

// Open server modal
async function openServerModal(guild) {
    const modal = document.getElementById('server-modal');
    const modalTitle = document.getElementById('modal-title');
    const modalBody = document.getElementById('modal-body');

    modalTitle.textContent = `Manage ${guild.name}`;

    // Get channels
    const res = await fetch(`${API_URL}/api/guild/${guild.id}/channels`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });

    const channels = await res.json();

    modalBody.innerHTML = `
        <h3>Enable Auto-Translate for Channels</h3>
        <input type="text" class="language-input" id="languages-input" placeholder="Languages (comma-separated, e.g., english, spanish)">
        <div id="channels-checkboxes">
            ${channels.map(ch => `
                <div class="channel-checkbox">
                    <input type="checkbox" id="ch-${ch.id}" value="${ch.id}">
                    <label for="ch-${ch.id}"># ${ch.name}</label>
                </div>
            `).join('')}
        </div>
        <div class="modal-actions">
            <button class="btn-secondary" onclick="closeModal()">Cancel</button>
            <button class="btn-primary" onclick="saveChannelSettings('${guild.id}')">Save</button>
        </div>
    `;

    modal.classList.add('active');
}

window.closeModal = function() {
    document.getElementById('server-modal').classList.remove('active');
};

window.saveChannelSettings = async function(guildId) {
    const languagesInput = document.getElementById('languages-input').value;
    const languages = languagesInput.split(',').map(l => l.trim()).filter(l => l);

    if (languages.length === 0) {
        alert('Please enter at least one language');
        return;
    }

    const checkboxes = document.querySelectorAll('#channels-checkboxes input:checked');
    
    for (const checkbox of checkboxes) {
        const channelId = checkbox.value;
        
        try {
            await fetch(`${API_URL}/api/autotranslate/channel`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ channelId, languages, enable: true })
            });
        } catch (error) {
            console.error('Failed to save channel settings:', error);
        }
    }

    closeModal();
    loadActiveChannels();
    alert('Settings saved!');
};

// Tab switching
document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.dataset.tab;
        
        document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));
        
        tab.classList.add('active');
        document.getElementById(`${tabName}-tab`).classList.add('active');
    });
});

// Load linked channels
async function loadLinkedChannels() {
    try {
        const res = await fetch(`${API_URL}/api/linkedchannels`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const groups = await res.json();
        const container = document.getElementById('linked-groups-list');
        container.innerHTML = '';

        if (groups.length === 0) {
            container.innerHTML = '<p style="text-align: center; color: #666;">No linked channel groups</p>';
            return;
        }

        groups.forEach(group => {
            const card = document.createElement('div');
            card.className = 'link-group-card';
            
            const channelsList = group.channels.map(ch => 
                `<div class="linked-channel-item">
                    <span>📢 <strong>#${ch.channelName}</strong></span>
                    <span class="language-badge">${ch.language}</span>
                    <span style="color: #666; font-size: 12px;">(${ch.guildName})</span>
                </div>`
            ).join('');

            card.innerHTML = `
                <div class="link-group-header">
                    <div>
                        <h3>🔗 Linked Group</h3>
                        <div class="link-group-id">ID: ${group.groupId}</div>
                    </div>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn-secondary" onclick="openAddToGroupModal('${group.groupId}', '${group.guildId}')">+ Add Channel</button>
                        <button class="btn-secondary btn-danger" onclick="deleteLinkGroup('${group.groupId}')">Delete</button>
                    </div>
                </div>
                <div>${channelsList}</div>
            `;
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Failed to load linked channels:', error);
    }
}

// Delete link group
window.deleteLinkGroup = async function(groupId) {
    if (!confirm('Delete this linked channel group?')) return;

    try {
        await fetch(`${API_URL}/api/linkedchannels/${groupId}`, {
            method: 'DELETE',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        loadLinkedChannels();
    } catch (error) {
        alert('Failed to delete link group');
    }
};

// Create link modal
let linkChannelCount = 0;
let availableChannelsForLink = [];

window.openCreateLinkModal = function() {
    const modal = document.getElementById('create-link-modal');
    const serverSelect = document.getElementById('link-server-select');
    
    // Populate server dropdown
    serverSelect.innerHTML = '<option value="">-- Select a server --</option>';
    window.availableGuilds.forEach(guild => {
        const option = document.createElement('option');
        option.value = guild.id;
        option.textContent = guild.name;
        serverSelect.appendChild(option);
    });
    
    // Reset
    linkChannelCount = 0;
    document.getElementById('link-channels-list').innerHTML = '';
    
    modal.classList.add('active');
};

window.closeCreateLinkModal = function() {
    document.getElementById('create-link-modal').classList.remove('active');
};

window.loadChannelsForLink = async function() {
    const guildId = document.getElementById('link-server-select').value;
    if (!guildId) return;

    try {
        const res = await fetch(`${API_URL}/api/guild/${guildId}/channels`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        availableChannelsForLink = await res.json();
        
        // Clear and add first two channels
        document.getElementById('link-channels-list').innerHTML = '';
        linkChannelCount = 0;
        addLinkChannel();
        addLinkChannel();
    } catch (error) {
        console.error('Failed to load channels:', error);
    }
};

window.addLinkChannel = function() {
    const container = document.getElementById('link-channels-list');
    const id = linkChannelCount++;
    
    const row = document.createElement('div');
    row.className = 'link-channel-row';
    row.id = `link-row-${id}`;
    
    const channelSelect = document.createElement('select');
    channelSelect.id = `channel-${id}`;
    channelSelect.innerHTML = '<option value="">-- Select channel --</option>';
    availableChannelsForLink.forEach(ch => {
        const option = document.createElement('option');
        option.value = ch.id;
        option.textContent = `# ${ch.name}`;
        channelSelect.appendChild(option);
    });
    
    const langInput = document.createElement('input');
    langInput.id = `lang-${id}`;
    langInput.type = 'text';
    langInput.placeholder = 'Language (e.g., english, es)';
    
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-link-btn';
    removeBtn.textContent = '✕';
    removeBtn.onclick = () => document.getElementById(`link-row-${id}`).remove();
    
    row.appendChild(channelSelect);
    row.appendChild(langInput);
    row.appendChild(removeBtn);
    container.appendChild(row);
};

window.saveLinkGroup = async function() {
    const guildId = document.getElementById('link-server-select').value;
    if (!guildId) {
        alert('Please select a server');
        return;
    }

    const channels = [];
    const rows = document.querySelectorAll('.link-channel-row');
    
    rows.forEach(row => {
        const channelId = row.querySelector('select').value;
        const language = row.querySelector('input').value.trim();
        
        if (channelId && language) {
            channels.push({ channelId, language });
        }
    });

    if (channels.length < 2) {
        alert('Please add at least 2 channels');
        return;
    }

    try {
        await fetch(`${API_URL}/api/linkedchannels`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ guildId, channels })
        });

        closeCreateLinkModal();
        loadLinkedChannels();
        alert('Linked channel group created!');
    } catch (error) {
        alert('Failed to create link group');
    }
};

// Add channel to existing group modal
window.openAddToGroupModal = async function(groupId, guildId) {
    const modal = document.getElementById('add-to-group-modal');
    document.getElementById('target-group-id').value = groupId;
    document.getElementById('target-guild-id').value = guildId;
    
    // Load channels for the guild
    try {
        const res = await fetch(`${API_URL}/api/guild/${guildId}/channels`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        const channels = await res.json();
        const channelSelect = document.getElementById('add-channel-select');
        
        channelSelect.innerHTML = '<option value="">-- Select a channel --</option>';
        channels.forEach(ch => {
            const option = document.createElement('option');
            option.value = ch.id;
            option.textContent = `# ${ch.name}`;
            channelSelect.appendChild(option);
        });
        
        document.getElementById('add-channel-language').value = '';
        modal.classList.add('active');
    } catch (error) {
        console.error('Failed to load channels:', error);
        alert('Failed to load channels');
    }
};

window.closeAddToGroupModal = function() {
    document.getElementById('add-to-group-modal').classList.remove('active');
};

window.saveAddToGroup = async function() {
    const groupId = document.getElementById('target-group-id').value;
    const channelId = document.getElementById('add-channel-select').value;
    const language = document.getElementById('add-channel-language').value.trim();
    
    if (!channelId) {
        alert('Please select a channel');
        return;
    }
    
    if (!language) {
        alert('Please enter a language');
        return;
    }
    
    try {
        await fetch(`${API_URL}/api/linkedchannels/${groupId}/channel`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ channelId, language })
        });
        
        closeAddToGroupModal();
        loadLinkedChannels();
        alert('Channel added to group!');
    } catch (error) {
        alert('Failed to add channel: ' + error.message);
    }
};

// Modal close
document.querySelector('.close').addEventListener('click', closeModal);

// Check for saved token on load
const savedToken = localStorage.getItem('authToken');
if (savedToken) {
    token = savedToken;
    showDashboard();
}
