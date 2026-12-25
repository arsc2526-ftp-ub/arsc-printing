import test from 'node:test'
import assert from 'node:assert/strict'
import {placePage,sheetGrid} from '../src/lib/sheet-layout'

const upright={width:595.28,height:841.89}

test('two upright pages sit side by side on a sideways sheet, as CUPS prints them',()=>{
 const grid=sheetGrid(2,'portrait')
 assert.deepEqual(grid,{cols:2,rows:1,width:841.89,height:595.28})
 const [first,second]=[0,1].map(slot=>placePage(grid,slot,upright,false))
 assert.ok(Math.abs(second.x-first.x-grid.width/2)<0.01)
 assert.equal(first.y,second.y)
 assert.ok(Math.abs(first.scale-Math.SQRT1_2)<0.01)
})

test('sideways slides are stacked on an upright sheet and four pages keep the page direction',()=>{
 assert.deepEqual(sheetGrid(2,'landscape'),{cols:1,rows:2,width:595.28,height:841.89})
 assert.deepEqual(sheetGrid(4,'portrait'),{cols:2,rows:2,width:595.28,height:841.89})
 assert.deepEqual(sheetGrid(4,'landscape'),{cols:2,rows:2,width:841.89,height:595.28})
})

test('original size keeps an A4 page exactly on the sheet while fit shrinks a larger page',()=>{
 const grid=sheetGrid(1,'portrait')
 assert.deepEqual(placePage(grid,0,upright,true),{x:0,y:0,scale:1})
 assert.ok(Math.abs(placePage(grid,0,{width:612,height:1008},false).scale-0.835)<0.01)
})
