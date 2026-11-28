<?php
$b=$_POST["idbij"]; $e=$_POST["exp"]; $f=$_POST["fin"]; $o=$_POST["ori"]; $c=$_POST["com"];
$cnx=mysqli_connect("localhost","root","","BD123");
$r1="select * from bijou where idBij='$b'";
$x1=mysqli_query($cnx,$r1);
if(mysqli_num_rows($x1)==0){ echo "Bijou inexistant"; }
else {
 $r2="select * from evaluation where idBij='$b' and idExp='$e'";
 $x2=mysqli_query($cnx,$r2);
 if(mysqli_num_rows($x2)>0){ echo "Bijou déjà évalué par cet expert"; }
 else { $r3="insert into evaluation values('$e','$b',$f,'$o','$c',now())"; mysqli_query($cnx,$r3); echo "Evaluation enregistrée avec succès"; }
}
?>
