// Inspect the submitted scene or the actual 2D draw, in player-relative
// ground units. The camera can pan off the character during a drag.
module.exports=async function watchCastAreas(page){
  await page.route('**/ground-aim.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('for(const mesh of layers)mesh.visible=false',`
      window.castLayers=layers
      window.castOrigin=player
      window.castDraws=[]
      window.castScreen=screen
      for(const mesh of layers)mesh.visible=false`)
    await route.fulfill({response,body})
  })
  await page.addInitScript(()=>{
    window.castMarks=()=>window.castLayers?.length?castLayers.filter(m=>m.visible).map(m=>({
      name:m.material.map.image.src.split('/').pop(),angle:-m.rotation.z,
      x:m.position.x-castOrigin.x,y:m.position.z-castOrigin.y,r:m.scale.x,halfLength:m.scale.y,depth:m.material.depthTest
    })):window.castDraws||[]
    const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage
    proto.drawImage=function(img,x,y,w,h){
      if(this.canvas.id==='overlay'&&this.globalCompositeOperation==='source-over'&&
        window.castScreen&&[114,129].includes(castOrigin.hero.id)&&img.src?.endsWith('/aim-line.png')){
        const [px,py]=castScreen(castOrigin,.12)
        const t=this.getTransform(),p=t.transformPoint({x:x+w/2,y:y+h/2})
        const sx=Math.hypot(t.a,t.c),sy=Math.hypot(t.b,t.d)
        const dpr=this.canvas.width/this.canvas.clientWidth
        castDraws.push({name:'aim-line.png',x:(p.x-px*dpr)/sx,y:(p.y-py*dpr)/sy,
          angle:Math.atan2(t.b/sy,t.a/sx),r:w/2,halfLength:h/2})
      }
      if(this.canvas.id==='overlay'&&this.globalCompositeOperation==='source-over'&&
        window.castScreen&&/aim-(zone|sector90|sector120|sector200)\.png$/.test(img.src)){
        const sector=!img.src.endsWith('zone.png')
        const [px,py]=castScreen(castOrigin,.12)
        const t=this.getTransform()
        const origin=t.transformPoint({x:x+w*(sector?1-272/img.naturalWidth:.5),y:y+h/2})
        const sx=Math.hypot(t.a,t.c),sy=Math.hypot(t.b,t.d)
        const dpr=this.canvas.width/this.canvas.clientWidth
        castDraws.push({name:img.src.split('/').pop(),x:(origin.x-px*dpr)/sx,y:(origin.y-py*dpr)/sy,
          angle:Math.atan2(t.b/sy,t.a/sx),r:w*(sector?256/img.naturalWidth:248/512)})
      }
      return draw.apply(this,arguments)
    }
  })
}
