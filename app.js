const API_ENDPOINT = 'https://fi.jcaguilar.dev/v1/escuela/persona';
const listBody = document.getElementById('recordsBody');
const tableCnt = document.getElementById('tableContainer');
const loader = document.getElementById('tableLoader');
const countBadge = document.getElementById('countBadge');
const notice = document.getElementById('noticeArea');
const refreshBtn = document.getElementById('refreshBtn');
const openNew = document.getElementById('openNewBtn');
const editSelectedBtn = document.getElementById('editSelectedBtn');
const deleteSelectedBtn = document.getElementById('deleteSelectedBtn');
const selectionNotice = document.getElementById('selectionNotice'); 
const modalEl = document.getElementById('formModal');
const modal = new bootstrap.Modal(modalEl);
const confirmModal = new bootstrap.Modal(document.getElementById('confirmModal'));
const form = document.getElementById('recordForm');
const submitBtn = document.getElementById('submitBtn');
const submitSpinner = document.getElementById('submitSpinner');
const submitLabel = document.getElementById('submitLabel');
const alertBox = document.getElementById('formAlert');
const editingId = document.getElementById('editingId');
const overlay = document.getElementById('overlayLoader');
const confirmText = document.getElementById('confirmText');
const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

let selectedRecord = null;


function showNotice(text, type='success'){
    notice.innerHTML = `<div class="alert alert-${type} mb-0">${text}</div>`;
    setTimeout(()=>{ notice.innerHTML = '' },5000);
}

function setLoading(state){
    overlay.classList.toggle('d-none', !state);
}

function showFormMessage(text, danger=false){
    alertBox.classList.toggle('d-none', false);
    alertBox.className = 'alert ' + (danger ? 'alert-danger' : 'alert-success');
    alertBox.textContent = text;
}

function hideFormMessage(){ alertBox.classList.add('d-none'); }

function escapeHtml(s){ if(!s) return ''; return s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'); }

function formatDate(d){
    if(!d) return '';
    if(d.includes('-')) return d.split('-').reverse().join('/');
    return d;
}

function toggleActionButtons(enable) {
    editSelectedBtn.disabled = !enable;
    deleteSelectedBtn.disabled = !enable;
    selectionNotice.classList.toggle('d-none', enable); 
}

function selectRow(tr, item) {
    const currentlySelected = listBody.querySelector('.table-active');
    if (currentlySelected) {
        currentlySelected.classList.remove('table-active');
    }
    
    tr.classList.add('table-active');
    selectedRecord = item;
    
    toggleActionButtons(true);
}


async function fetchAll(){
    loader.style.display = 'block';
    tableCnt.style.display = 'none';
    listBody.innerHTML = '';
    selectedRecord = null; 
    toggleActionButtons(false); 
    try{
        const res = await fetch(API_ENDPOINT);
        if(!res.ok) throw new Error(res.status + ' ' + res.statusText);
        const items = await res.json();
        renderRows(items || []);
    }catch(err){
        loader.textContent = 'Error al cargar: ' + err.message;
        showNotice('No se pudieron obtener los registros', 'danger');
    }
}

function renderRows(items){
    listBody.innerHTML = '';
    if(!Array.isArray(items) || items.length === 0){
        loader.textContent = 'No hay registros';
        countBadge.textContent = '0';
        tableCnt.style.display = 'none';
        selectionNotice.classList.add('d-none');
        return;
    }
    loader.style.display = 'none';
    tableCnt.style.display = 'block';
    selectionNotice.classList.remove('d-none'); 
    
    items.forEach((it)=>{
        const tr = document.createElement('tr');
        const rolMap = { '1':'Alumno','2':'Profesor','3':'Administrador','4':'Otro' };
        const roleText = it.rol || rolMap[String(it.rol)] || 'N/A';
        
        tr.innerHTML = `
            <td data-label="ID">${it.id}</td>
            <td data-label="Nombre">${escapeHtml(it.nombre)}</td>
            <td data-label="Apellido">${escapeHtml(it.apellido)}</td>
            <td data-label="Sexo">${escapeHtml(it.sexo)}</td>
            <td data-label="F. Nac.">${formatDate(it.fh_nac)}</td>
            <td data-label="Rol">${escapeHtml(roleText)}</td>
        `;
        
        tr.addEventListener('click',()=>selectRow(tr, it));
        
        listBody.appendChild(tr);
    });
    countBadge.textContent = String(items.length);
}

function normalizeToInputDate(s){
    if(!s) return '';
    if(s.includes('/')){
        const p = s.split('/');
        return `${p[2]}-${p[1].padStart(2,'0')}-${p[0].padStart(2,'0')}`;
    }
    return s;
}

function openEdit(item){
    hideFormMessage();
    editingId.value = item.id;
    document.getElementById('firstName').value = item.nombre || '';
    document.getElementById('lastName').value = item.apellido || '';
    document.getElementById('gender').value = (item.sexo || '').toUpperCase();
    document.getElementById('birth').value = normalizeToInputDate(item.fh_nac);
    document.getElementById('role').value = item.rol ? String(item.rol) : '';
    document.getElementById('modalTitle').textContent = `Editar registro (ID: ${item.id})`; 
    submitLabel.textContent = 'Actualizar';
    modal.show();
}

function askDelete(item){
    confirmText.textContent = `¿Confirmas eliminar a ${item.nombre} ${item.apellido} (ID: ${item.id})? Esta acción no se puede deshacer.`;
    confirmDeleteBtn.dataset.id = item.id;
    confirmModal.show();
}


openNew.addEventListener('click', ()=>{
    form.reset();
    hideFormMessage();
    editingId.value = '';
    document.getElementById('modalTitle').textContent = 'Nuevo registro';
    submitLabel.textContent = 'Guardar';
    modal.show();
    document.getElementById('firstName').focus();
});

editSelectedBtn.addEventListener('click', ()=>{
    if (selectedRecord) {
        openEdit(selectedRecord);
    }
});

deleteSelectedBtn.addEventListener('click', ()=>{
    if (selectedRecord) {
        askDelete(selectedRecord);
    }
});

confirmDeleteBtn.addEventListener('click', async ()=>{
    const id = confirmDeleteBtn.dataset.id;
    confirmModal.hide();
    setLoading(true);
    try{
        const res = await fetch(API_ENDPOINT, {
            method:'DELETE',
            headers:{ 'Content-Type':'application/json' },
            body: JSON.stringify({ id_persona: id }) 
        });
        if(!res.ok) throw new Error('Estado '+res.status);
        showNotice('Registro eliminado correctamente','success');
        await fetchAll();
    }catch(err){
        showNotice('No se pudo eliminar: ' + err.message,'danger');
    }finally{ setLoading(false); }
});

form.addEventListener('submit', async (e)=>{
    e.preventDefault();
    hideFormMessage();
    const first = document.getElementById('firstName').value.trim();
    const last = document.getElementById('lastName').value.trim();
    const gender = document.getElementById('gender').value;
    const birth = document.getElementById('birth').value;
    const role = document.getElementById('role').value;

    if(first.length < 2){ showFormMessage('Nombre inválido', true); return; }
    if(last.length < 2){ showFormMessage('Apellido inválido', true); return; }
    if(!gender){ showFormMessage('Selecciona sexo', true); return; }
    if(!birth){ showFormMessage('Ingresa fecha de nacimiento', true); return; }
    if(!role){ showFormMessage('Selecciona rol', true); return; }

    const payload = {
        nombre: first,
        apellido: last,
        sexo: gender,
        fh_nac: birth,
        id_rol: Number(role)
    };
    const editing = editingId.value;
    const method = editing ? 'PATCH' : 'POST';
    if(editing) payload.id_persona = editing;
    submitBtn.disabled = true;
    submitSpinner.classList.remove('d-none');
    try{
        const res = await fetch(API_ENDPOINT, {
            method,
            headers:{ 'Content-Type':'application/json' },
            body: JSON.stringify(payload)
        });
        if(!res.ok){
            const txt = await res.text().catch(()=>res.statusText);
            throw new Error(txt || 'Error en servidor');
        }
        showNotice(editing ? 'Registro actualizado' : 'Registro creado', 'success');
        modal.hide();
        await fetchAll();
    }catch(err){
        showFormMessage('Fallo: ' + err.message, true);
    }finally{
        submitBtn.disabled = false;
        submitSpinner.classList.add('d-none');
    }
});

refreshBtn.addEventListener('click', fetchAll);

document.addEventListener('DOMContentLoaded', fetchAll);