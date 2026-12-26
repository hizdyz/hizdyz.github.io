#!/usr/bin/env python3
"""把「打印到班」成绩 xlsx 转成 data/scores.json。
用法：python3 scripts/import-scores.py 成绩表.xlsx "2027 届高三 12 月月考" 2026-12-14 [输出路径]
      历史成绩：输出到 data/scores-history/<id>.json，再补 index.json
只依赖标准库（zipfile + xml）。
"""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET

NS = '{http://schemas.openxmlformats.org/spreadsheetml/2006/main}'
REL = '{http://schemas.openxmlformats.org/officeDocument/2006/relationships}'

RAW_SUBJECTS = ['语文', '数学', '英语', '日语', '物理', '化学', '生物', '政治', '历史', '地理']
SCALED = {'化学': '化赋', '生物': '生赋', '政治': '政赋', '地理': '地赋'}


def num(v):
    """单元格 -> 数字；空/非数字返回 None"""
    if v is None:
        return None
    s = str(v).strip()
    if not s:
        return None
    try:
        f = float(s)
        return int(f) if f == int(f) else f
    except ValueError:
        return None


def read_sheets(path):
    z = zipfile.ZipFile(path)
    shared = []
    if 'xl/sharedStrings.xml' in z.namelist():
        for si in ET.fromstring(z.read('xl/sharedStrings.xml')).findall(NS + 'si'):
            shared.append(''.join(t.text or '' for t in si.iter(NS + 't')))
    rels = ET.fromstring(z.read('xl/_rels/workbook.xml.rels'))
    rmap = {r.get('Id'): r.get('Target') for r in rels}
    wb = ET.fromstring(z.read('xl/workbook.xml'))
    sheets = {s.get('name'): s.get(REL + 'id') for s in wb.find(NS + 'sheets')}

    def col_idx(ref):
        m = re.match(r'([A-Z]+)', ref)
        n = 0
        for c in m.group(1):
            n = n * 26 + ord(c) - 64
        return n - 1

    out = {}
    for name, rid in sheets.items():
        ws = ET.fromstring(z.read('xl/' + rmap[rid].lstrip('/')))
        rows = []
        for row in ws.iter(NS + 'row'):
            cells = {}
            for c in row.findall(NS + 'c'):
                t = c.get('t')
                v = c.find(NS + 'v')
                if t == 's' and v is not None:
                    val = shared[int(v.text)]
                elif t == 'inlineStr':
                    val = ''.join(x.text or '' for x in c.iter(NS + 't'))
                else:
                    val = v.text if v is not None else ''
                cells[col_idx(c.get('r'))] = val
            if cells:
                rows.append([cells.get(i, '') for i in range(max(cells) + 1)])
        out[name] = rows
    return out


def dicts(rows, head_key=None):
    """把表格转成 dict 列表；head_key 用来跳过标题行（如学科分析表第一行是表名）"""
    idx = 0
    if head_key:
        for i, r in enumerate(rows):
            if head_key in r:
                idx = i
                break
    head = rows[idx]
    out = []
    for r in rows[idx + 1:]:
        r = r + [''] * (len(head) - len(r))
        out.append(dict(zip(head, r)))
    return out


def scores_of(row):
    scores = {}
    for s in RAW_SUBJECTS:
        v = num(row.get(s))
        if v is not None:
            scores[s] = v
    scaled = {}
    for s, col in SCALED.items():
        if s in scores:
            v = num(row.get(col))
            if v is not None:
                scaled[s] = v
    return scores, scaled


def main():
    path = sys.argv[1]
    exam = sys.argv[2] if len(sys.argv) > 2 else '月考'
    date = sys.argv[3] if len(sys.argv) > 3 else ''
    out = sys.argv[4] if len(sys.argv) > 4 else 'data/scores.json'
    sheets = read_sheets(path)

    total = dicts(sheets.get('总成绩', []))
    ranks = {}
    for key in ('物理成绩分析', '历史成绩分析'):
        for r in dicts(sheets.get(key, [])):
            no = r.get('考号', '').strip()
            if no:
                ranks[no] = r

    students = []
    for r in total:
        name = (r.get('姓名') or '').strip()
        no = (r.get('考号') or '').strip()
        if not name or not no:
            continue
        scores, scaled = scores_of(r)
        rk = ranks.get(no, {})
        # 物理/历史分析表里带日语、赋分更全，优先用它的分数
        if rk:
            sc2, scl2 = scores_of(rk)
            if sc2:
                scores, scaled = sc2, scl2
        item = {
            'name': name,
            'no': no,
            'cls': (r.get('班级') or '').strip(),
            'track': (r.get('选科组合') or '').strip(),
            'scores': scores,
        }
        if scaled:
            item['scaled'] = scaled
        t = num(rk.get('总分')) if rk else None
        st = num(rk.get('赋分')) if rk else None
        if t is None:
            t = num(r.get('总分'))
        if st is None:
            st = num(r.get('赋分'))
        if t is not None:
            item['total'] = t
        if st is not None:
            item['scaledTotal'] = st
        rk_grade = num(rk.get('级位')) if rk else None
        rk_class = num(rk.get('班位')) if rk else None
        if rk_grade is not None:
            item['rank'] = rk_grade
        if rk_class is not None:
            item['classRank'] = rk_class
        students.append(item)

    analysis = []
    for r in dicts(sheets.get('学科分析表', []), head_key='学科'):
        sub = (r.get('学科') or '').strip()
        if not sub:
            continue
        row = {'subject': sub}
        for key, dst in (
            ('实考人数', 'count'), ('缺考人数', 'absent'), ('满分', 'full'),
            ('最高分', 'max'), ('最低分', 'min'), ('平均分', 'avg'),
            ('中位数', 'median'), ('标准差', 'std'),
            ('优秀率%', 'excellent'), ('及格率%', 'pass'), ('低分率%', 'low'),
        ):
            v = num(r.get(key))
            if v is not None:
                row[dst] = v
        analysis.append(row)

    data = {
        'exam': {
            'name': exam,
            'date': date,
            'updated': '2026-12-17',
            'source': '年级打印表',
            'note': '数据来自年级下发的打印表，如与班主任手里的有出入，以班主任为准。',
        },
        'analysis': analysis,
        'students': students,
    }
    with open(out, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    print(f'{out}: {len(students)} 人，{len(analysis)} 个学科，{round(len(json.dumps(data, ensure_ascii=False))/1024)} KB')


if __name__ == '__main__':
    main()
