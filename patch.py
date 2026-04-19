import os
path = r"d:\Dealdrop\web\src\pages\PostDeal.tsx"
with open(path, "r", encoding="utf-8") as f:
    text = f.read()

# Replace 1
target1 = "} catch (err: any) {\n            setError(err.message);"
target1_crlf = "} catch (err: any) {\r\n            setError(err.message);"
rep1 = "} catch (err: any) {\r\n            console.error('Deal Posting Error:', err);\r\n            setError(err.message || 'An unknown error occurred while posting.');"
text = text.replace(target1_crlf, rep1).replace(target1, rep1)

# Replace 2
target2 = "{posting ? <Loader2 className=\"animate-spin\" /> : 'LAUNCH DEAL'}\n                                    </button>"
target2_crlf = "{posting ? <Loader2 className=\"animate-spin\" /> : 'LAUNCH DEAL'}\r\n                                    </button>"
rep2 = "{posting ? <Loader2 className=\"animate-spin\" /> : 'LAUNCH DEAL'}\r\n                                    </button>\r\n                                    {error && (\r\n                                        <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className=\"text-red-500 font-bold text-center uppercase tracking-widest text-xs mt-4\">\r\n                                            ⚠️ {error}\r\n                                        </motion.p>\r\n                                    )}"
text = text.replace(target2_crlf, rep2).replace(target2, rep2)

with open(path, "w", encoding="utf-8", newline="") as f:
    f.write(text)
print("Patch applied")
