"""Store import from CSV/Excel: check first (nothing saved), then all rows or none, each change in the audit log."""
import io
import zipfile

from django.core.files.uploadedfile import SimpleUploadedFile

from audit.models import AuditEntry
from catalog.models import Store

from .tests import API, Base, verified_client


def csv_file(text, name="stores.csv"):
    return SimpleUploadedFile(name, text.encode("utf-8-sig"), content_type="text/csv")


def xlsx_file(rows, name="stores.xlsx"):
    """A minimal real .xlsx: shared strings for text, a plain number for numbers."""
    strings, xml_rows = [], []
    for r, row in enumerate(rows, start=1):
        cells = []
        for c, value in enumerate(row):
            ref = f"{chr(65 + c)}{r}"
            if isinstance(value, (int, float)):
                cells.append(f'<c r="{ref}"><v>{value}</v></c>')
            else:
                strings.append(value)
                cells.append(f'<c r="{ref}" t="s"><v>{len(strings) - 1}</v></c>')
        xml_rows.append(f'<row r="{r}">{"".join(cells)}</row>')
    ns = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"'
    rel = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"'
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as z:
        z.writestr("xl/workbook.xml", f'<workbook {ns} {rel}><sheets><sheet name="Dokonlar" sheetId="1" r:id="rId1"/></sheets></workbook>')
        z.writestr("xl/_rels/workbook.xml.rels", '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Target="worksheets/sheet1.xml" Type="worksheet"/></Relationships>')
        z.writestr("xl/sharedStrings.xml", f'<sst {ns}>' + "".join(f"<si><t>{s}</t></si>" for s in strings) + "</sst>")
        z.writestr("xl/worksheets/sheet1.xml", f'<worksheet {ns}><sheetData>{"".join(xml_rows)}</sheetData></worksheet>')
    return SimpleUploadedFile(name, buffer.getvalue())


class StoreImportTests(Base):
    def post(self, upload, apply=False, user=None):
        client = verified_client(user or self.manager)
        return client.post(API + "stores/import", {"file": upload, "apply": "true" if apply else "false"})

    def test_check_saves_nothing_and_says_what_each_row_would_do(self):
        text = "slug;name;categories;phone;is_published\nyangi-dokon;Yangi Do'kon;kiyim;+998 71 000-00-02;ha\ndemo-moda;;;+998 71 000-00-09;\n"
        response = self.post(csv_file(text))
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["summary"], {"create": 1, "update": 1, "unchanged": 0, "invalid": 0})
        self.assertEqual(body["rows"][1]["changes"], ["phone"])
        self.assertFalse(body["applied"])
        self.assertFalse(Store.objects.filter(slug="yangi-dokon").exists())
        self.assertEqual(Store.objects.get(slug="demo-moda").phone, "+998 71 000-00-01")

    def test_apply_saves_all_rows_and_writes_the_audit_log(self):
        text = "slug,name,categories,zone\nyangi-dokon,Yangi,kiyim,\ndemo-moda,Demo Moda 2,,\n"
        response = self.post(csv_file(text), apply=True)
        self.assertEqual(response.status_code, 200, response.content)
        self.assertTrue(response.json()["applied"])
        new = Store.objects.get(slug="yangi-dokon")
        self.assertFalse(new.is_published)  # new stores stay hidden unless the file says otherwise
        self.assertEqual(list(new.categories.values_list("slug", flat=True)), ["kiyim"])
        self.assertEqual(Store.objects.get(slug="demo-moda").name, "Demo Moda 2")
        self.assertEqual(Store.objects.get(slug="demo-moda").zone, self.zone)  # empty cell: left as it was
        entries = AuditEntry.objects.filter(user=self.manager, object_type="catalog.store")
        self.assertEqual(sorted(entries.values_list("action", flat=True)), [AuditEntry.CREATE, AuditEntry.UPDATE])

    def test_one_bad_row_means_nothing_is_saved(self):
        text = "slug,name,categories,zone,phone\nbir,Bir,kiyim,,\nikki,Ikki,yoq-kategoriya,,\nuch,Uch,kiyim,X-9-99,\nbir,Takror,kiyim,,\ntort,Tort,kiyim,,salom\n"
        response = self.post(csv_file(text), apply=True)
        self.assertEqual(response.status_code, 400)
        rows = response.json()["rows"]
        self.assertEqual(rows[0]["errors"], {})
        self.assertIn("categories", rows[1]["errors"])
        self.assertIn("zone", rows[2]["errors"])
        self.assertEqual(rows[3]["errors"]["slug"], "repeated:2")
        self.assertIn("phone", rows[4]["errors"])  # the model's own phone validator
        self.assertEqual(response.json()["summary"]["invalid"], 4)
        self.assertFalse(Store.objects.filter(slug="bir").exists())

    def test_a_new_store_needs_a_name_and_a_zone_cannot_take_two_stores(self):
        text = "slug,name,categories,zone\nnomsiz,,kiyim,\nboshqa,Boshqa,kiyim,B-2-03\n"
        rows = self.post(csv_file(text)).json()["rows"]
        self.assertIn("name", rows[0]["errors"])
        self.assertIn("zone", rows[1]["errors"])  # B-2-03 already belongs to demo-moda

    def test_excel_file_is_read_like_csv(self):
        upload = xlsx_file([["slug", "name", "categories", "phone"], ["excel-dokon", "Excel", "kiyim", "+998 71 000-00-03"], ["demo-moda", "Demo Moda", "kiyim", ""]])
        body = self.post(upload, apply=True).json()
        self.assertTrue(body["applied"], body)
        self.assertEqual(body["summary"], {"create": 1, "update": 0, "unchanged": 1, "invalid": 0})
        self.assertEqual(Store.objects.get(slug="excel-dokon").phone, "+998 71 000-00-03")

    def test_bad_files_are_refused_as_a_whole(self):
        cases = [
            (SimpleUploadedFile("a.txt", b"slug\nx"), "bad_type"),
            (csv_file("name\nX\n"), "slug_column_required"),
            (csv_file("slug,parol\nx,1\n"), "unknown_columns:parol"),
            (SimpleUploadedFile("a.xlsx", b"not a zip"), "bad_excel"),
            (SimpleUploadedFile("a.csv", "slug\nдо".encode("cp1251")), "not_utf8"),
        ]
        for upload, error in cases:
            with self.subTest(error=error):
                response = self.post(upload)
                self.assertEqual(response.status_code, 400)
                self.assertEqual(response.json()["file_error"], error)

    def test_a_far_away_cell_reference_is_refused_without_building_a_huge_row(self):
        upload = xlsx_file([["slug"], ["x"]])
        with zipfile.ZipFile(io.BytesIO(upload.read())) as src:
            parts = {name: src.read(name) for name in src.namelist()}
        parts["xl/worksheets/sheet1.xml"] = parts["xl/worksheets/sheet1.xml"].replace(
            b'<c r="A2"', b'<c r="ZZZZZZZZ2"')  # column index ~2 * 10**11
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, "w") as z:
            for name, data in parts.items():
                z.writestr(name, data)
        response = self.post(SimpleUploadedFile("big.xlsx", buffer.getvalue()))
        self.assertEqual((response.status_code, response.json()["file_error"]), (400, "too_many_columns"))

    def test_only_roles_that_add_and_change_stores_may_import(self):
        self.assertEqual(self.post(csv_file("slug\nx\n"), user=self.analyst).status_code, 403)
