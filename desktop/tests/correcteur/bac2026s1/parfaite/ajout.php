<?php
$id=$_POST["id"]; $d=$_POST["desc"]; $p=$_POST["prix"]; $po=$_POST["poids"]; $met=$_POST["met"];
$cnx=mysqli_connect("localhost","root","","BD123");
$req="insert into bijou values('$id','$d',$p,$po)";
$res=mysqli_query($cnx,$req);
for($i=0;$i<count($met);$i++){ $req2="insert into composition values('$id','".$met[$i]."')"; $res2=mysqli_query($cnx,$req2); }
if($res){ echo "Ajout effectué avec succès"; } else { echo "Erreur d'insertion"; }
?>
