const K='sgdm-v1', FM={liga:'Liga (todos contra todos)',eliminacion:'Eliminación directa',suizo:'Sistema suizo'}, RL={admin:'Administrador general',organizador:'Organizador de torneo',participante:'Participante'};
let S=null,F=null;

try{S=JSON.parse(localStorage.getItem(K))}catch(x){}
if(!S)S={
    me:0,sel:1,users:[
    {id:1,name:'Administrador',email:'admin@sgdm.uy',role:'admin',blocked:0},
    {id:2,name:'Marta Organizadora',email:'marta@sgdm.uy',role:'organizador',blocked:0},
    {id:3,name:'Julián Jugador',email:'julian@sgdm.uy',role:'participante',blocked:0}
    ],
    
    ts:[{
        id:1,name:'Copa Liceo 2027',sport:'Fútbol',format:'liga',start:'2027-03-10',deadline:'2027-03-01',cap:8,
        rules:'Partidos de 40 minutos. Victoria 3 puntos, empate 1.',owner:2,
        entries:['Los Halcones','Atlético Norte','Club Unión','Tigres'].map((t,i)=>({team:t,user:10+i,code:cd(1,t)})),matches:[]}],log:[]
    };
    
    function cd(i,t){
        let h=5381;for(const c of i+t) h=(h*33^c.charCodeAt(0))>>>0;
        return i+'-'+h.toString(36).toUpperCase()
    }

const save=()=>{try{localStorage.setItem(K,JSON.stringify(S))}catch(x){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const me=()=>S.users.find(u=>u.id===S.me&&!u.blocked),T=()=>S.ts.find(t=>t.id===S.sel);
const lg=a=>{S.log.unshift({at:new Date().toLocaleString('es-UY'),u:me()?.email||'-',a});S.log=S.log.slice(0,100)};
const fl=(k,m)=>{F=[k,m];render()};
const go=v=>{location.hash=v};
const can=t=>{const u=me();return u&&(u.role==='admin'||u.id===t.owner)};

function table(t){
    const p={};
    t.entries.forEach(e=>p[e.team]=[0,0,0,0,0,0]);
    t.matches.forEach(m=>{
        if(!m.b){
            (p[m.a]=p[m.a]||[0,0,0,0,0,0])[0]+=3;
        return
    }
    if(m.sa==null)
        return;[[m.a,m.sa,m.sb],[m.b,m.sb,m.sa]].forEach(([n,f,c])=>{const r=p[n]=p[n]||[0,0,0,0,0,0];r[1]++;r[5]+=f-c;

            if(f>c){
                r[0]+=3;r[2]++
            } else if(f==c){
                r[0]++;r[3]++
            } else r[4]++})
            });

    return Object.entries(p).sort((a,b)=>b[1][0]-a[1][0]||b[1][5]-a[1][5]||a[0].localeCompare(b[0]))}

function card(t){
    return `<div class="card"><h2><a href="#torneo" onclick="S.sel=${t.id}">${esc(t.name)}</a>
    </h2>${esc(t.sport)} · ${FM[t.format]}<br>Inicio: ${esc(t.start)} · Cupos: ${t.entries.length}/${t.cap}</div>`
}

function login(i){
    const u=S.users.find(u=>u.id===i);
    if(u.blocked){
        lg('login fallido (bloqueada) '+u.email);save();return fl('err','Tu cuenta está bloqueada. Contactá al administrador.')
    }
    S.me=i;lg('login ok');save();go('inicio');render()}

function registro(){
    const n=$v('rn').trim(),r=$v('rr');if(!n)return fl('err','Escribí tu nombre para crear la cuenta.');
    const id=Date.now();S.users.push({id,name:n,email:n.toLowerCase().replace(/\s+/g,'.')+'@demo.uy',role:r,blocked:0});lg('registro '+n);login(id)}
    const $v=i=>document.getElementById(i).value;

function crear(){
    const t={id:Date.now(),name:$v('cn').trim(),sport:$v('cs').trim(),format:$v('cf'),start:$v('ci'),deadline:$v('cd'),cap:+$v('cc'),rules:$v('cr'),owner:S.me,entries:[],matches:[]};
        if(!t.name||!t.sport||!t.start||!t.deadline||!(t.cap>=2&&t.cap<=256))
            return fl('err','Completá todos los campos. El cupo debe estar entre 2 y 256.');
        if(t.deadline>t.start)return fl('err','El cierre de inscripción debe ser antes de la fecha de inicio.');
            S.ts.push(t);S.sel=t.id;lg('crear torneo '+t.name);save();F=null;go('torneo');render()}

function inscribir(){
    const t=T(),team=$v('it').trim(),u=me();
    if(!team)return fl('err','Escribí el nombre de tu equipo o jugador.');
    if(new Date().toISOString().slice(0,10)>t.deadline)
        return fl('err','La inscripción ya cerró.');
    if(t.entries.length>=t.cap)
        return fl('err','El torneo no tiene más cupos.');
    if(t.entries.some(e=>e.team===team||e.user===u.id))
        return fl('err','Ya estás inscripto o ese nombre ya existe.');
        t.entries.push({team,user:u.id,code:cd(t.id,team)});
        lg('inscripción '+t.name);
        save();
        fl('ok','¡Inscripción lista! Tu comprobante está en Mi perfil.')
    }

function resultado(i){
    const t=T(),m=t.matches[i],a=$v('a'+i),b=$v('b'+i);
    if(a===''||b===''||+a<0||+b<0||!Number.isInteger(+a)||!Number.isInteger(+b))
        return fl('err','Resultado inválido. Usá números enteros.');
    if(t.format==='eliminacion'&&+a===+b)
        return fl('err','En eliminación directa no puede haber empate.');
    m.sa=+a;m.sb=+b;m.by=me().email;m.at=new Date().toLocaleString('es-UY');
    lg(`resultado ${m.a} ${a}-${b} ${m.b}`);
    save();
    fl('ok','Resultado guardado.')
}

function ronda(){
    const t=T(),tm=t.entries.map(e=>e.team),last=Math.max(0,...t.matches.map(m=>m.rnd));
    if(tm.length<2)
        return fl('err','Se necesitan al menos 2 equipos inscriptos.');
    if(t.format==='liga'){
            if(last)
                return fl('err','El calendario ya fue generado.');
        let a=tm.slice();
        if(a.length%2)a.push(null);
            const n=a.length;

        for(let r=0;r<n-1;r++){
            for(let i=0;i<n/2;i++)
                if(a[i]&&a[n-1-i])t.matches.push({
                rnd:r+1,a:a[i],b:a[n-1-i]});
                a=[a[0],a[n-1],...a.slice(1,n-1)]
            }
        }
    else {
        if(t.matches.some(m=>m.rnd==last&&m.b&&m.sa==null))
            return fl('err','Cargá todos los resultados de la ronda actual primero.');
            let o;
            if(!last)o=tm;
        else if(t.format==='eliminacion'){
            o=t.matches.filter(m=>m.rnd==last).map(m=>!m.b||m.sa>m.sb?m.a:m.b);
            if(o.length==1)
                return fl('ok','¡Torneo terminado! Campeón: '+o[0])
            }
        else{
            const p=Object.fromEntries(table(t));o=tm.slice().sort((x,y)=>p[y][0]-p[x][0])
        }

        for(let i=0;i<o.length;i+=2)
            t.matches.push(o[i+1]?{rnd:last+1,a:o[i],b:o[i+1]}:{rnd:last+1,a:o[i],b:null,sa:1,sb:0})
    }
    lg('generar ronda '+t.name);
    save();
    fl('ok','Calendario actualizado.')
}

function adm(i,a){
    if(a==='t')S.users.find(u=>u.id===i).blocked^=1;
    else S.users=S.users.filter(u=>u.id!==i);
    lg(`admin ${a} usuario ${i}`);
    save();
    render()
}    

function resetDemo(){
    try{
        localStorage.removeItem(K)
    }
    catch(x){}location.reload()
}

const V={
    inicio:['SGDM · Gestión Deportiva','view-inicio'],
    buscar:['Buscar torneos','view-buscar'],
    login:['Ingresar','view-login'],
    crear:['Crear torneo','view-crear'],
    torneo:['Torneo','view-torneo'],
    perfil:['Mi perfil','view-perfil'],
    admin:['Panel de administración','view-admin']
};

function template(id){
    const el=document.getElementById(id);
    return el ? el.content.cloneNode(true) : null
}

function renderInicio(){
    const box=document.getElementById('latest-tournaments');
    box.innerHTML=S.ts.slice(-4).reverse().map(card).join('')||'<p>Todavía no hay torneos.</p>'
}

function renderLogin(){
    document.getElementById('demo-users').innerHTML=S.users.map(u=>
        `<button class="sec" onclick="login(${u.id})">${esc(u.name)} · ${RL[u.role]}${u.blocked?' (bloqueada)':''}</button>`
    ).join('')
}

function renderCrear(){
    const u=me();
    if(!u||u.role==='participante'){
        document.getElementById('app').innerHTML='';
        document.getElementById('app').append(template('view-denied'));
        document.querySelector('#app .err').textContent='Solo organizadores pueden crear torneos.'
    }
}

function renderTournament(){
    const t=T(),u=me();
    if(!t){
        document.getElementById('app').innerHTML='';
        document.getElementById('app').append(template('view-not-found'));
        return
    }

    document.getElementById('tournament-title').textContent=t.name;
    document.getElementById('tournament-info').innerHTML=`${esc(t.sport)} · ${esc(FM[t.format])}<br>Inicio: ${esc(t.start)} · Inscripción hasta: ${esc(t.deadline)} · Cupos: ${t.entries.length}/${t.cap}`;
    document.getElementById('tournament-rules').textContent=t.rules||'Sin reglas cargadas.';

    const enrollment=document.getElementById('tournament-enrollment');
    if(u&&u.role==='participante')
        enrollment.innerHTML='<label>Nombre de tu equipo o jugador<input id="it"></label><button onclick="inscribir()">Inscribirme</button>';
    else if(!u)
        enrollment.innerHTML='<p><a href="#login">Ingresá</a> para inscribirte.</p>';
    else enrollment.innerHTML='';

    document.getElementById('tournament-table').innerHTML=table(t).map(([k,v])=>
        `<tr><td>${esc(k)}</td>${v.map(n=>`<td>${n}</td>`).join('')}</tr>`
    ).join('');

    document.getElementById('tournament-matches').innerHTML=t.matches.map((m,i)=>
        `<div class="card">Ronda ${m.rnd}: <b>${esc(m.a)}</b> vs <b>${esc(m.b||'(libre)')}</b> — ${m.sa!=null?m.sa+' - '+m.sb:'pendiente'}${can(t)&&m.b&&m.sa==null?`<div class="row"><input id="a${i}" type="number" min="0" aria-label="Goles local"><input id="b${i}" type="number" min="0" aria-label="Goles visitante"><button onclick="resultado(${i})">Guardar</button></div>`:''}</div>`
    ).join('')||'<p>Todavía no hay partidos.</p>';

    document.getElementById('tournament-action').innerHTML=can(t)?
        `<button onclick="ronda()">${t.format==='liga'?'Generar calendario':'Generar siguiente ronda'}</button>`:''
}

function renderProfile(){
    const u=me();
    if(!u){
        document.getElementById('app').innerHTML='';
        document.getElementById('app').append(template('view-denied'));
        document.querySelector('#app .err').textContent='Ingresá para ver tu perfil.';
        return
    }

    document.getElementById('profile-info').innerHTML=`${esc(u.name)} · ${esc(u.email)}<br>Rol: <b>${esc(RL[u.role])}</b>`;
    const es=S.ts.flatMap(t=>t.entries.filter(e=>e.user===u.id).map(e=>({...e,tn:t.name})));
    document.getElementById('profile-enrollment').innerHTML=es.map(e=>
        `<div class="card">${esc(e.tn)} — ${esc(e.team)}<br>Comprobante: <b>${esc(e.code)}</b></div>`
    ).join('')||'<p>Sin inscripciones.</p>';

    const box=document.getElementById('profile-tournaments');
    box.innerHTML=u.role!=='participante'?'<h2>Mis torneos</h2>'+S.ts.filter(t=>t.owner===u.id).map(card).join(''):''
}

function renderAdmin(){
    if(me()?.role!=='admin'){
        document.getElementById('app').innerHTML='';
        document.getElementById('app').append(template('view-denied'));
        document.querySelector('#app .err').textContent='Solo el administrador puede ver este panel.';
        return
    }

    document.getElementById('admin-users').innerHTML=S.users.map(u=>
        `<tr><td>${esc(u.name)}<br><small>${esc(u.email)}</small></td><td>${esc(RL[u.role])}</td><td>${u.blocked?'BLOQUEADO':'Activo'}</td><td>${u.id===S.me?'—':`<button onclick="adm(${u.id},'t')">${u.blocked?'Desbloquear':'Bloquear'}</button><button class="sec" onclick="if(confirm('¿Eliminar esta cuenta?'))adm(${u.id},'d')">Eliminar</button>`}</td></tr>`
    ).join('');

    document.getElementById('admin-log').innerHTML=S.log.slice(0,30).map(l=>
        `<tr><td>${esc(l.at)}</td><td>${esc(l.u)}</td><td>${esc(l.a)}</td></tr>`
    ).join('');

    const ms=S.ts.flatMap(t=>t.matches.filter(m=>m.by).map(m=>({...m,tn:t.name})));
    document.getElementById('admin-results').innerHTML=ms.map(m=>
        `<tr><td>${esc(m.tn)}</td><td>${esc(m.a)} vs ${esc(m.b)}</td><td>${m.sa}-${m.sb}</td><td>${esc(m.by)}</td><td>${esc(m.at)}</td></tr>`
    ).join('')
}

function lst(){
    const s=$v('bs').toLowerCase(),f=$v('bf');
    document.getElementById('lst').innerHTML=S.ts.filter(t=>(t.name+t.sport).toLowerCase().includes(s)&&(!f||t.format===f)).map(card).join('')||'<p>No encontramos torneos con esa búsqueda.</p>'
}

function render(){
    const u=me(),v=(location.hash||'#inicio').slice(1),view=(V[v]||V.inicio);
    document.title=view[0]+' · SGDM';

    document.getElementById('nav').innerHTML='<a href="#inicio">Inicio</a><a href="#buscar">Torneos</a>'+(u&&u.role!=='participante'?'<a href="#crear">Crear torneo</a>':'')+(u?.role==='admin'?'<a href="#admin">Panel admin</a>':'')+(u?'<a href="#perfil">Mi perfil</a><a href="#login" onclick="S.me=0;save()">Salir</a>':'<a href="#login">Ingresar</a>');

    const app=document.getElementById('app');
    app.innerHTML='';

    if(F)app.insertAdjacentHTML('beforeend',`<p class="${F[0]}" role="alert">${esc(F[1])}</p>`);
    F=null;

    app.append(template(view[1]));

    if(v==='inicio')renderInicio();
    if(v==='buscar')lst();
    if(v==='login')renderLogin();
    if(v==='crear')renderCrear();
    if(v==='torneo')renderTournament();
    if(v==='perfil')renderProfile();
    if(v==='admin')renderAdmin()
}

addEventListener('hashchange',()=>{F=null;render()});
render();