# Repackages the ES modules of three.js and Jolt as ordinary scripts, so that the game also runs by opening index.html.
# Usage: perl tools/bundle.pl <folder with the downloaded files>     (files and versions are listed in README.md)
use strict; my $d = shift or die "folder?"; 
sub slurp { open my $f, '<:raw', "$d/$_[0]" or die "$_[0]: $!"; local $/; my $t = <$f>; $t =~ s/^\/\/# sourceMappingURL.*$//mg; $t =~ s/\r//g; $t }
sub names { my ($s, $imp) = @_; $s =~ s/\s+/ /g; join ',', map { /^\s*(\S+) as (\S+)\s*$/ ? "$1:$2" : /(\S+)/ ? $1 : () } split /,/, $s }
sub key { my $k = shift; $k =~ s/.*\///; $k =~ s/\.js$//; $k =~ s/^three\.//; $k }
sub wrap { my ($file, $name) = @_; my $t = slurp($file); my (@post, $lic); $lic = $t =~ m{(/\*\*\s*\* \@license.*?\*/)}s ? "$1\n" : '';
  $t =~ s/\bexport\s*\{([^}]*)\}\s*from\s*["']([^"']*)["'];?/my ($n, $m) = ($1, key($2)); push @post, map { \/^\s*(\S+) as (\S+)\s*$\/ ? "E.$2=M['$m'].$1;" : \/(\S+)\/ ? "E.$1=M['$m'].$1;" : () } split(\/,\/, $n); ''/ge;
  $t =~ s/\bexport\s*\*\s*from\s*["']([^"']*)["'];?/push @post, "Object.assign(E,M['" . key($1) . "']);"; ''/ge;
  $t =~ s/\bimport\s*\{([^}]*)\}\s*from\s*["']([^"']*)["'];?/"const{" . names($1) . "}=M['" . key($2) . "'];"/ge;
  $t =~ s/\bimport\s*\*\s*as\s+(\w+)\s*from\s*["']([^"']*)["'];?/"const $1=M['" . key($2) . "'];"/ge;
  $t =~ s/\bimport\s+(\w+)\s+from\s*["']([^"']*)["'];?/"const $1=M['" . key($2) . "'].default;"/ge;
  $t =~ s/(^|[;}\n])\s*import\s*["'][^"']*["'];?/$1/g;
  $t =~ s/\bexport default (\w+);/push @post, "E.default=$1;"; ''/ge;
  $t =~ s/\bexport (class|function|const) (\w+)/push @post, "E.$2=$2;"; "$1 $2"/ge;
  $t =~ s/\bexport\s*\{([^}]*)\};?/push @post, map { \/^\s*(\S+) as (\S+)\s*$\/ ? "E.$2=$1;" : \/(\S+)\/ ? "E.$1=$1;" : () } split(\/,\/, $1); ''/ge;
  return "$lic(function(M){'use strict';const E=M['$name']={};\n$t\n" . join('', @post) . "\n})(globalThis.__M=globalThis.__M||{});\n"; }
sub out { my ($f, $t) = @_; open my $o, '>:raw', "vendor/$f" or die $!; print $o $t; close $o; print "$f ", length($t), "\n" }
out('three.js', wrap('three.core.min.js', 'core') . wrap('three.nodes.min.js', 'nodes') . wrap('three.webgpu.min.js', 'webgpu') . "{const M=globalThis.__M;globalThis.THREE=Object.assign({},M.core,M.nodes,M.webgpu);globalThis.TSL=M.tsl=M.nodes;}\n");
my $tr = ''; $tr .= wrap("tr_$_.js", $_) for qw(TranspilerUtils AST Linker GLSLDecoder TSLEncoder Transpiler); $tr =~ s/M\['(webgpu|tsl)'\]/M['$1']/g;
# Fixes: every variable is a real copy (GLSL semantics), chained declarations each get their own, `p.x = ..` counts as writing p
sub fix { my ($a, $b) = @_; index($tr, $a) >= 0 or die "transpiler changed: $a"; substr($tr, index($tr, $a), length $a) = $b }
fix("property += node.property;", "property += node.property.split('.')[0];");
fix("if ( value.isNumericExpression ) {", "if ( isBuiltinType( type ) ) {");
fix("varStr += ' = ' + valueStr;", "varStr += ' = ' + valueStr + ( isBuiltinType( type ) ? '.toVar()' : '' );");
fix("if ( node.needsToVar ) {", "if ( false ) {");
fix("import { isExpression, isPrimitive }", "import { isExpression, isPrimitive, isBuiltinType }") if index($tr, "import { isExpression, isPrimitive }") >= 0;
fix("const{isExpression,isPrimitive}", "const{isExpression,isPrimitive,isBuiltinType}") if index($tr, "const{isExpression,isPrimitive}") >= 0;
out('transpiler.js', "// three.js GLSL to TSL transpiler, MIT licence, see three.LICENSE\n$tr" );
my $j = slurp('jolt.js'); $j =~ s/export default Jolt;//; $j =~ s/import\.meta\.url/(document.baseURI)/g; $j =~ s/await import\("node:module"\)/{}/g; out('jolt.js', $j . "\nglobalThis.Jolt=Jolt;\n");
