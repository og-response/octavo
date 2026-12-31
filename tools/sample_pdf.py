"""Writes a short document to try Octavo with.

python tools/sample_pdf.py sample.pdf
"""
import sys

W,H=595,842
def t(x,y,s,size=11,f="F1",g="0.12 0.12 0.13"):
    s=s.replace('\\','\\\\').replace('(','\\(').replace(')','\\)')
    return f"{g} rg BT /{f} {size} Tf {x} {y} Td ({s}) Tj ET\n"
def box(x,y,w,h,c): return f"{c} rg {x} {y} {w} {h} re f\n"
RED="0.86 0.12 0.23"; DARK="0.07 0.07 0.08"; SOFT="0.95 0.94 0.93"
pages=[]
# cover
c=box(0,540,W,302,DARK)+box(56,540,8,120,RED)+t(80,640,"Field Notes on",30,"F2","1 1 1")+t(80,602,"Folding Paper",30,"F2","1 1 1")+t(80,568,"A small handbook for bookbinders",13,"F1","0.75 0.75 0.77")
c+=t(56,480,"One sheet, three folds, eight leaves.",18,"F2")
for i,line in enumerate(["An octavo is the size a book takes when a printed sheet is folded","three times. The pages are set on the sheet out of order, some of them","upside down, so that they read in sequence once the sheet is folded","and its edges are cut."]):
    c+=t(56,448-i*18,line,12)
for k in range(8):
    x=56+(k%4)*122; y=250-(k//4)*110
    c+=box(x,y,116,104,RED if k==5 else SOFT)+t(x+10,y+12,str(k+1),22,"F2","1 1 1" if k==5 else "0.3 0.3 0.32")
pages.append(c)
# table
c=t(56,770,"Common book sizes",24,"F2")+box(56,752,60,4,RED)
c+=t(56,722,"The name says how many times the sheet was folded.",12)
rows=[("Format","Folds","Leaves","Pages","Height"),("Folio","1","2","4","38 cm"),("Quarto","2","4","8","30 cm"),("Octavo","3","8","16","23 cm"),("Duodecimo","4","12","24","19 cm"),("Sextodecimo","4","16","32","17 cm")]
for r,row in enumerate(rows):
    y=682-r*30
    if r==0: c+=box(56,y-9,483,28,DARK)
    elif row[0]=="Octavo": c+=box(56,y-9,483,28,"0.98 0.87 0.88")
    elif r%2==0: c+=box(56,y-9,483,28,SOFT)
    for x,v in zip((68,200,285,365,450),row):
        c+=t(x,y,v,11,"F2" if r==0 else "F1","1 1 1" if r==0 else "0.12 0.12 0.13")
c+=t(56,460,"Binding in eight steps",16,"F2")
for i,s in enumerate(["Cut the board a little larger than the leaves.","Fold each sheet with a bone folder.","Gather the sections in order.","Pierce the folds.","Sew the sections onto tapes.","Glue the spine and let it dry.","Attach the boards.","Cover them with cloth."]):
    c+=box(56,432-i*26,16,16,RED)+t(61,436-i*26,str(i+1),9,"F2","1 1 1")+t(84,436-i*26,s,12)
pages.append(c)
for n in range(3,9):
    c=t(56,770,["Choosing paper","Grain direction","Sewing","Rounding the spine","Cloth and leather","Titling"][n-3],24,"F2")+box(56,752,60,4,RED)
    words="A leaf that folds with the grain lies flat and turns softly. Test a strip by wetting one side: it curls across the grain, and the axis of the curl runs along it. Keep the grain parallel to the spine in every part of the book.".split()
    y=720
    for p in range(4):
        line=""
        for w in words*1:
            if len(line)+len(w)>82: c+=t(56,y,line,12); y-=18; line=""
            line+=w+" "
        c+=t(56,y,line,12); y-=34
    c+=t(290,40,str(n),10)
    pages.append(c)
objs=["<< /Type /Catalog /Pages 2 0 R /Outlines 5 0 R >>",None,
 "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",None]
kids=[]
for c in pages:
    pn=len(objs)+1; kids.append(pn)
    objs.append(f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {W} {H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {pn+1} 0 R >>")
    objs.append(f"<< /Length {len(c)} >>\nstream\n{c}endstream")
objs[1]=f"<< /Type /Pages /Kids [{' '.join(f'{k} 0 R' for k in kids)}] /Count {len(kids)} >>"
titles=["Folding paper","Common book sizes","Choosing paper","Grain direction","Sewing"]
first=len(objs)+1
objs[4]=f"<< /Type /Outlines /First {first} 0 R /Last {first+len(titles)-1} 0 R /Count {len(titles)} >>"
for i,ti in enumerate(titles):
    d=f"<< /Title ({ti}) /Parent 5 0 R /Dest [{kids[i]} 0 R /Fit]"
    if i: d+=f" /Prev {first+i-1} 0 R"
    if i<len(titles)-1: d+=f" /Next {first+i+1} 0 R"
    objs.append(d+" >>")
out=bytearray(b"%PDF-1.7\n"); off=[]
for i,o in enumerate(objs,1):
    off.append(len(out)); out+=f"{i} 0 obj\n{o}\nendobj\n".encode('latin-1')
x=len(out)
out+=f"xref\n0 {len(objs)+1}\n0000000000 65535 f \n".encode()+"".join(f"{o:010d} 00000 n \n" for o in off).encode()
out+=f"trailer\n<< /Size {len(objs)+1} /Root 1 0 R /Info << /Title (Folding Paper) >> >>\nstartxref\n{x}\n%%EOF\n".encode()
open(sys.argv[1],'wb').write(out)
