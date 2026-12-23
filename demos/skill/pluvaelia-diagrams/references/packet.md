# Packet (`packet`)

A packet diagram shows the fields of a network packet or a register, bit by bit.

## Bit ranges

Each line is a range of bits, a colon and the name of the field. One row holds 32 bits.

```pluvaelia
packet
title Start of a TCP header
0-15 : Source port
16-31 : Destination port
32-63 : Sequence number
```

## Field lengths

`+4` takes the next 4 bits, so you do not have to count. `bits 16` changes how many bits stand in a row. A color goes at the end of the line.

```pluvaelia
packet
title DNS header
bits 16
+16 : Transaction id
+1 : QR
+4 : Opcode
+1 : AA
+1 : TC
+1 : RD
+1 : RA
+3 : Zero
+4 : Answer code #fde68a
```
