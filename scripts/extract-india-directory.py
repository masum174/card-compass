"""Read the supplied workbook as data. Requires openpyxl; never executes cells/macros."""
import hashlib, json, sys
from pathlib import Path
import openpyxl
source=Path(sys.argv[1]); target=Path(sys.argv[2])
book=openpyxl.load_workbook(source,read_only=True,data_only=True)
records=[]
for sheet in book:
    for rownum,row in enumerate(sheet.iter_rows(min_row=7,values_only=True),7):
        if not row[0]: continue
        if str(row[0]).startswith('CC-'):
            key,issuer,name,product,network,edition,segment,status=row
            kind='credit'
        elif str(row[0]).startswith('DC-'):
            key,issuer,banktype,name,segment,network=row
            product=name; edition=None; status=None; kind='debit'
        elif str(row[0]).startswith('FP-'):
            key,issuer,segment,name,use,network=row
            product=name; edition=None; status=None; kind='other'
        else: raise ValueError('Unexpected row identifier')
        records.append(dict(sourceId=key,issuer=issuer,name=name,product=product,networkClaim=network,editionClaim=edition,segmentClaim=segment,statusClaim=status,kind=kind,sheet=sheet.title,row=rownum))
out=dict(schemaVersion=1,sourceFile=source.name,sha256=hashlib.sha256(source.read_bytes()).hexdigest(),importedAt='2026-12-05',warning='User-supplied directory, not issuer evidence. Network, edition, status and benefits require independent verification.',records=records)
target.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print(len(records),'rows preserved')
