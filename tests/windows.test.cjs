const test=require('node:test');const assert=require('node:assert/strict');const crypto=require('node:crypto');
const {Coordinator,SnapshotStore,LinkFiles}=require(process.env.SYMLINK_TEST_BUNDLE);
const {fixture,fs,path}=require('./fixtures.cjs');const {host}=require('./host.cjs');
async function tree(root){
 const out={};
 async function walk(p){const s=await fs.lstat(p),rel=path.relative(root,p)||'.';
  if(s.isSymbolicLink())out[rel]=`link:${await fs.readlink(p)}`;
  else if(s.isDirectory()){out[rel]='dir';for(const n of (await fs.readdir(p)).sort())await walk(path.join(p,n));}
  else out[rel]=`file:${crypto.createHash('sha256').update(await fs.readFile(p)).digest('hex')}`;}
 await walk(root);return out;
}
test('on Windows the plugin shows one notice and never touches links, snapshots, marker or data.json',async t=>{
 const f=await fixture(t),plugin=path.join(f.vault,'.obsidian/plugins/symlink-manager');await fs.mkdir(plugin,{recursive:true});
 let fail=false;const disk={...fs,unlink:async p=>{if(fail)throw Object.assign(Error('permission denied'),{code:'EACCES'});return fs.unlink(p);}};
 const m=new Coordinator(new LinkFiles(f.vault,disk),new SnapshotStore(plugin));await m.open(async()=>null);
 const second=path.join(f.root,'second');await fs.mkdir(second);
 const kept=f.entry({name:'kept'}),missing=f.entry({name:'missing',sourcePath:second});assert.equal((await m.add(kept)).success,true);assert.equal((await m.add(missing)).success,true);
 fail=true;assert.equal((await m.setEnabled(kept.id,false)).success,false);assert(m.pending);m.close();
 await fs.unlink(path.join(f.vault,'missing'));
 const legacy={symlinks:[{...f.entry({name:'legacy'}),active:true}]};
 await fs.writeFile(path.join(plugin,'data.json'),JSON.stringify(legacy));
 const before=await tree(f.root);
 for(const name of ['symlink-manager-state.initialized','data.json'])assert(before[path.relative(f.root,path.join(plugin,name))],name);
 assert.equal(before['vault/kept'],`link:${f.source}`);assert.equal(before['vault/missing'],undefined);

 const w=host(f.root,legacy,'win32'),reached=[],adapter=w.app.vault.adapter;
 Object.defineProperty(w.app.vault,'adapter',{get(){reached.push('adapter');return adapter;}});
 w.plugin.loadData=async()=>{reached.push('loadData');return legacy;};
 await w.plugin.onload();
 assert.deepEqual(w.notices,['Symlink Manager supports macOS and Linux only. On Windows it makes no changes and leaves existing links as they are.']);
 assert.equal(w.plugin.settingTab,undefined);assert.deepEqual(w.plugin.commands,[]);assert.deepEqual(w.plugin.ribbons,[]);
 w.plugin.onunload();
 assert.deepEqual(reached,[]);
 assert.deepEqual(await tree(f.root),before);

 const native=host(f.root,legacy);await native.plugin.onload();native.plugin.onunload();
 assert.notDeepEqual(await tree(f.root),before,'control: the same vault changes on a supported platform');
});
