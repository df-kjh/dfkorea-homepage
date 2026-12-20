#!/bin/sh
clang++ -O3 -std=c++17 -fobjc-arc -framework Foundation -framework Metal Render.mm -o /tmp/dfk-redesign/render
