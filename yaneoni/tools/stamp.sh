#!/bin/sh
# 公開前に実行: src の読み込みに版番号を付け、古いファイルとの混在を防ぐ。使い方: sh tools/stamp.sh 2（session.js の VERSION も同じ番号に上げる）
cd "$(dirname "$0")/.." && sed -i -E "s#(from '\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$1'#" src/*.js && sed -i -E "s#(from '\.\./src/[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$1'#" test/*.js && sed -i -E "s#(src/main\.js)(\?v=[0-9]+)?#\1?v=$1#" index.html
