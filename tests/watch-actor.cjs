// Observe the rendered clip without exposing test state in the live game.
module.exports=async function watchActor(page){
  await page.route('**/field.js',async route=>{
    const response=await route.fetch()
    const body=(await response.text()).replace('renderer.render(scene,camera)','window.world=scene;window.actor=models.get(player);renderer.render(scene,camera)')
    await route.fulfill({response,body})
  })
}
