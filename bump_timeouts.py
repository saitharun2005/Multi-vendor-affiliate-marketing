import re

# Update product_search_service.dart
path1 = r"d:\Dealdrop\mobile\lib\features\search\data\product_search_service.dart"
with open(path1, "r", encoding="utf-8") as f:
    text = f.read()
text = re.sub(r'\.timeout\(const Duration\(seconds:\s*10\)\)', '.timeout(const Duration(seconds: 45))', text)
text = re.sub(r'\.timeout\(const Duration\(seconds:\s*8\)\)', '.timeout(const Duration(seconds: 30))', text)
with open(path1, "w", encoding="utf-8") as f:
    f.write(text)

# Update search_screen.dart
path2 = r"d:\Dealdrop\mobile\lib\features\search\presentation\search_screen.dart"
with open(path2, "r", encoding="utf-8") as f:
    text = f.read()

text = re.sub(r'\.timeout\(const Duration\(seconds:\s*10\)\)', '.timeout(const Duration(seconds: 30))', text)
text = re.sub(r'\.timeout\(\s*const Duration\(seconds:\s*15\),\s*\)', '.timeout(const Duration(seconds: 45))', text)

with open(path2, "w", encoding="utf-8") as f:
    f.write(text)

print("Timeouts bumped!")
