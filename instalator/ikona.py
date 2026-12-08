import sys,io
import cairosvg
from PIL import Image
S='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><g transform="translate(0 1)"><path fill="#f28a34" d="M6 6c9 2 16 7 20 13a30 30 0 0 1 12 0C42 13 49 8 58 6c3 11 2 20-2 27L34 57a3 3 0 0 1-4 0L8 33C4 26 3 17 6 6z"/><path fill="#fff3e2" d="M8 33c8-1 15 3 20 11l4 13.8a3 3 0 0 1-2-.8zM56 33c-8-1-15 3-20 11l-4 13.8a3 3 0 0 0 2-.8z"/><path fill="#211d29" d="M11 12c5 2 9 5 11 9-4 1-7 3-9 6-2-5-3-10-2-15zM53 12c-5 2-9 5-11 9 4 1 7 3 9 6 2-5 3-10 2-15zM27.5 52.5h9L34 57a3 3 0 0 1-4 0z"/><path stroke="#211d29" stroke-width="3.4" stroke-linecap="round" d="M18.5 33.5l6 2.5M45.5 33.5l-6 2.5"/></g></svg>'''
im=[Image.open(io.BytesIO(cairosvg.svg2png(S.encode(),output_width=n,output_height=n))).convert('RGBA') for n in (256,64,48,32,24,16)]
im[0].save(sys.argv[1],format='ICO',sizes=[(i.width,i.height) for i in im],append_images=im[1:])
