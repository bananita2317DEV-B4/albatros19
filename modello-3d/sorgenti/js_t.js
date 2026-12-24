(function(){const A=window.AL; if(!A.scene) return; A.applyTheme(); const {camera,renderer,scene,stage}=A;
function size(){const w=stage.clientWidth,h=stage.clientHeight; renderer.setSize(w,h,false); camera.aspect=w/h; camera.updateProjectionMatrix();}
size(); window.__cam=(x,y,z,tx,ty,tz)=>{camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);renderer.render(scene,camera);};
window.__cam(28,8,22,9.5,1.2,0);})();
